const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const app = require("./Index");
const demo = require("./config/demo");
const { chromium } = require("../client/node_modules/playwright-core");
const { once } = require("node:events");
let server, browser, preview;
async function verify() {
  await require("./config/db")();
  assert.equal(mongoose.connection.name, "applyiq");
  const jobs = require("./models/Application"),
    users = require("./models/User");
  async function snapshot() {
    const user = await users
      .findOne(demo)
      .select("weeklyGoal updatedAt")
      .lean();
    const rows = await jobs.find({ user: demo._id }).sort({ _id: 1 }).lean();
    assert.equal(user.weeklyGoal, 8);
    assert.equal(rows.length, 36);
    assert.equal(
      new Set(rows.map((j) => j.company + "/" + j.position)).size,
      36,
    );
    return { user, rows };
  }
  const before = await snapshot();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(base + "/health")).status, 200);
  for (const origin of [
    process.env.CLIENT_ORIGIN || "http://localhost:5173",
    "https://blocked.invalid",
  ]) {
    const r = await fetch(base + "/api/auth/demo", {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
    });
    assert.equal(
      r.headers.get("access-control-allow-origin"),
      origin.includes("blocked") ? null : origin,
    );
  }
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: demo.email,
      password: process.env.DEMO_PASSWORD,
    }),
  });
  assert.equal(login.status, 200);
  const account = await login.json();
  assert(account.demo && !account.password);
  console.log("Dedicated seed, health, CORS and password login passed");
  preview = await (
    await import("../client/node_modules/vite/dist/node/index.js")
  ).preview({
    root: require("path").resolve(__dirname, "../client"),
    preview: { host: "localhost", port: 4173, strictPort: true },
  });
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const p = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  p.setDefaultTimeout(30000);
  await p.route("**/api/**", async (r) =>
    r.fulfill({
      response: await r.fetch({
        url: base + "/api" + r.request().url().split("/api")[1],
      }),
    }),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (name, v) => p.locator('[name="' + name + '"]').fill(v);
  const write = async (method, action) => {
    const [r] = await Promise.all([
      p.waitForResponse((r) => r.request().method() === method),
      action(),
    ]);
    assert(r.ok());
    return r.json();
  };
  for (const path of ["/login", "/"]) {
    await p.goto("http://localhost:4173" + path);
    await click("Try Demo");
    await p.waitForURL("**/dashboard");
    await p.locator('progress[max="8"]').waitFor();
    if (path === "/login") {
      await click("Sign out");
      await p.locator("[name=email]").waitFor();
    }
  }
  const metrics = () => p.locator(".metrics strong").allTextContents();
  assert.deepEqual(await metrics(), ["32", "4", "20", "8", "4", "4", "50%"]);
  await click("Analytics");
  assert.deepEqual(await metrics(), ["38%", "13%", "50%"]);
  assert.equal(await p.locator(".bars").last().locator("i").count(), 6);
  await click("Calendar");
  const events = await p.locator("section.panel .row span").count();
  assert(events > 0);
  await click("Reminders");
  assert.equal(await p.getByRole("checkbox").count(), 20);
  assert.equal(await p.locator("input:checked").count(), 1);
  await write("PUT", () =>
    p.locator("input:not(:checked)[type=checkbox]").first().click(),
  );
  await p.locator("input:checked").nth(1).waitFor();
  await click("Settings");
  await fill("goal", "9");
  assert.equal(await write("PUT", () => click("Save goal")), 9);
  console.log(
    "Both demo buttons, analytics, calendar (" +
      events +
      " visible events), reminders and goal passed",
  );
  await click("New Application");
  await fill("company", "QA Finch");
  await fill("position", "QA Trial");
  await write("POST", () => click("Save application"));
  await click("Job Board");
  const move = p.getByLabel("Move QA Trial");
  assert.equal(
    (await write("PUT", () => move.selectOption("Interview"))).status,
    "Interview",
  );
  assert.equal(
    (
      await write("PUT", () =>
        p
          .locator(".board article")
          .filter({ has: move })
          .dragTo(p.locator(".board section h2").nth(3)),
      )
    ).status,
    "Offer",
  );
  await click("Applications");
  await p.getByLabel("Search applications").fill("QA Trial");
  await p.locator(".role").first().click();
  await click("Edit application");
  await fill("company", "QA Elm");
  assert.equal(
    (await write("PUT", () => click("Save application"))).company,
    "QA Elm",
  );
  await p.getByText("QA Elm", { exact: true }).click();
  await click("Delete");
  await write("DELETE", () => click("Confirm deletion"));
  await p.reload();
  await p.locator('progress[max="9"]').waitFor();
  const headers = {
    Authorization: "Bearer " + account.token,
    "Content-Type": "application/json",
  };
  assert.equal(await (await fetch(base + "/api/goal", { headers })).json(), 8);
  const post = (body) =>
    fetch(base + "/api/applications", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  assert.equal((await post({ user: demo._id })).status, 400);
  for (let i = 0; i < 15; i++)
    assert.equal(
      (await post({ company: "Trial", position: "Role" })).status,
      i === 14 ? 429 : 201,
    );
  const putGoal = () =>
    fetch(base + "/api/goal", {
      headers,
      method: "PUT",
      body: JSON.stringify({ weeklyGoal: 10 }),
    });
  for (let i = 0; i < 84; i++) assert.equal((await putGoal()).status, 200);
  assert.equal((await putGoal()).status, 429);
  assert.equal(
    (
      await fetch(base + "/api/auth/register", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Reserved",
          email: demo.email,
          password: require("node:crypto").randomUUID(),
        }),
      })
    ).status,
    403,
  );
  assert.deepEqual(await snapshot(), before);
  console.log(
    "CRUD, Kanban dropdown and drag, session isolation, field protection, record limit and unchanged MongoDB seed passed",
  );
}
verify()
  .catch((e) => {
    console.error(
      e.name,
      e.stack
        .split("\n")
        .filter((l) => l.includes("verify-demo.cjs"))
        .join("\n"),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    preview?.httpServer.close();
    server?.close();
    await mongoose.disconnect();
  });
