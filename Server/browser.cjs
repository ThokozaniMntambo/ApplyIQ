const { chromium } = require("../client/node_modules/playwright-core");
const assert = require("node:assert/strict");
module.exports = async (base, account) => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    headless: true,
  });
  try {
    const preview =
      await import("../client/node_modules/vite/dist/node/index.js").then((v) =>
        v.preview({
          root: require("path").resolve(__dirname, "../client"),
          preview: { host: "localhost", port: 4173, strictPort: true },
        }),
      );
    browser.on("disconnected", () => preview.httpServer.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/**", (route) =>
      route
        .fetch({ url: base + route.request().url().split("/api")[1] })
        .then((response) => route.fulfill({ response })),
    );
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const fill = (name, value) =>
      page.locator('[name="' + name + '"]').fill(value);
    async function fits() {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        page.url(),
      );
    }
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(process.env.TEST_URL || "http://localhost:4173");
      await page.locator("figure").waitFor();
      await fits();
    }
    await page.getByRole("link", { name: "Sign in" }).first().click();
    await fill("email", account.email);
    await fill("password", account.password);
    await click("Sign in");
    await click("New Application");
    await fill("company", "Oak");
    await fill("position", "Developer");
    await fill("followUpDate", "2025-01-01");
    await click("Save application");
    await page.locator("dialog").waitFor({ state: "hidden" });
    await click("Job Board");
    await page.route(
      "**/api/applications/*",
      (route) =>
        route.fulfill({ status: 503, json: { message: "Update unavailable" } }),
      { times: 1 },
    );
    await page.getByLabel("Move Developer").selectOption("Offer");
    await page.getByText("Update unavailable", { exact: false }).waitFor();
    assert.equal(
      await page.getByLabel("Move Developer").inputValue(),
      "Applied",
    );
    await page.getByLabel("Move Developer").selectOption("Interview");
    await page.getByText("Interview · 1").waitFor();
    await page
      .locator(".board article")
      .dragTo(page.locator(".board section").nth(1));
    await page.getByText("Applied · 1").waitFor();
    await click("Reminders");
    await page.getByText("Overdue").click();
    await page.getByText("Completed").waitFor();
    await click("Settings");
    await fill("goal", "9");
    await click("Save goal");
    await page.getByText("Weekly goal saved.").waitFor();
    for (const width of [768, 390]) {
      await page.setViewportSize({ width, height: 850 });
      for (const name of [
        "Overview",
        "Analytics",
        "Calendar",
        "Reminders",
        "Job Board",
        "Applications",
      ]) {
        if (await page.getByLabel("Menu").isVisible()) await click("Menu");
        await click(name);
        await fits();
      }
    }
    await page.getByLabel("Search applications").fill("Oak");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      click("Export CSV"),
    ]);
    assert.match(
      require("fs").readFileSync(await file.path(), "utf8"),
      /"Oak","Developer"/,
    );
    await page.getByLabel("Search applications").fill("");
    await page.locator(".role").first().click();
    await click("Edit application");
    await fill("company", "Elm");
    await fits();
    await click("Save application");
    await page.getByText("Elm", { exact: true }).click();
    await click("Delete");
    await click("Confirm deletion");
    await page.getByText("No matching applications.").waitFor();
    await click("Sign out");
    await page.locator("[name=email]").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
};
