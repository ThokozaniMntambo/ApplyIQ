const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  MongoMemoryServer,
} = require("../client/node_modules/mongodb-memory-server-core");
const mongoose = require("mongoose");
test("isolated API and workspace", async (t) => {
  if (process.env.STORAGE_DOUBLE) {
    for (const name of ["User", "Application"])
      require("./storage-double.cjs")(require("./models/" + name));
  } else {
    const db = await MongoMemoryServer.create();
    t.after(() => db.stop());
    await mongoose.connect(db.getUri());
  }
  process.env.JWT_SECRET = require("crypto").randomBytes(32).toString("hex");
  const server = require("./Index").listen(0);
  t.after(async () => {
    server.close();
    await mongoose.disconnect();
  });
  const base = "http://localhost:" + server.address().port + "/api";
  async function call(path, method = "GET", data, token, status = 200) {
    const r = await fetch(base + path, {
      method,
      headers: {
        Authorization: "Bearer " + (token || ""),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    assert.equal(r.status, status, path);
    return r.json();
  }
  const account = {
    name: "Demo",
    email: "demo@example.test",
    password: "temporary-test-only",
  };
  await call("/auth/register", "POST", account, null, 201);
  const { token } = await call("/auth/login", "POST", account);
  const other = (
    await call(
      "/auth/register",
      "POST",
      { ...account, email: "other@example.test" },
      null,
      201,
    )
  ).token;
  const path = "/applications";
  await call(path, "GET", undefined, null, 401);
  const job = await call(
    path,
    "POST",
    { company: "Oak", position: "Developer" },
    token,
    201,
  );
  const id = path + "/" + job._id;
  assert.equal(job.currency, "ZAR");
  assert.deepEqual(await call(path, "GET", undefined, other), []);
  await call(id, "PUT", { user: job.user }, token, 400);
  await call(id, "PUT", { url: "javascript:void(0)" }, token, 400);
  await call(id, "PUT", { followUpDate: "2026-02-31" }, token, 400);
  await call("/goal", "PUT", { weeklyGoal: -1 }, token, 400);
  await call(
    "/auth/login",
    "POST",
    { email: { $ne: null }, password: "bad" },
    null,
    400,
  );
  await call(id, "PUT", { status: "Bad" }, token, 400);
  await call(id, "PUT", { status: "Offer" }, other, 404);
  await call(id, "DELETE", undefined, other, 404);
  assert.equal(
    (await call(id, "PUT", { status: "Interview" }, token)).status,
    "Interview",
  );
  await call("/goal", "PUT", { weeklyGoal: 12 }, token);
  assert.equal(await call("/goal", "GET", undefined, other), 5);
  await call(id, "DELETE", undefined, token);
  if (process.env.BROWSER_TEST) await require("./browser.cjs")(base, account);
  for (let i = 0; i < 21; i++) {
    const r = await fetch(base + "/auth/login", { method: "POST" });
    if (r.status === 429) return;
  }
  assert.fail("Expected authentication throttling");
});
