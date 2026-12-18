require("dotenv").config({ quiet: true });
const express = require("express");
const app = express();
const prod = process.env.NODE_ENV === "production";
const origin = process.env.CLIENT_ORIGIN || (!prod && "http://localhost:5173");
if (
  !origin ||
  !process.env.JWT_SECRET ||
  (prod &&
    (process.env.JWT_SECRET.length < 32 || !/^https:\/\/[^/]+$/.test(origin)))
)
  throw Error("Check CLIENT_ORIGIN and JWT_SECRET");
app.disable("x-powered-by");
if (prod && new URL(origin).origin !== origin)
  throw Error("Invalid CLIENT_ORIGIN");
if (process.env.TRUST_PROXY_HOPS === "1") app.set("trust proxy", 1);
app.use(require("cors")({ origin: [origin] }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json({ limit: "32kb" }));
app.use("/api/applications", require("./routes/applicationRoutes"));
const { protect } = require("./middleware/authMiddleware");
app.get("/api/goal", protect, (req, res) => res.json(req.user.weeklyGoal));
app.put("/api/goal", protect, async (req, res) => {
  const n = req.body?.weeklyGoal;
  if (!Number.isInteger(n) || n < 1 || n > 500)
    return res.status(400).json({ message: "Choose a target from 1 to 500." });
  req.user.weeklyGoal = n;
  if (!req.demo) await req.user.save();
  res.json(n);
});
const attempts = new Map();
setInterval(() => {
  for (const [key, v] of attempts)
    if (v.until < Date.now()) attempts.delete(key);
}, 60000).unref();
app.use("/api/auth", (req, res, next) => {
  let v = attempts.get(req.ip);
  if (!v || v.until < Date.now())
    attempts.set(req.ip, (v = { until: Date.now() + 900000, count: 0 }));
  if (++v.count > 20)
    return res
      .status(429)
      .json({ message: "Too many attempts. Try again in 15 minutes." });
  next();
});
app.post("/api/auth/demo", require("./demo").start);
app.use(
  "/api/auth",
  (req, res, next) => {
    const { email, password, name } = req.body || {};
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      typeof password !== "string" ||
      !password ||
      (req.path.toLowerCase().startsWith("/register") &&
        (!/^\S+@\S+\.\S+$/.test(email) ||
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 100 ||
          password.length < 8 ||
          Buffer.byteLength(password) > 72))
    )
      return res.status(400).json({
        message:
          "Check your name, email and password (8 characters minimum, 72 bytes maximum).",
      });
    next();
  },
  require("./routes/authRoutes"),
);
app.get("/health", (req, res) =>
  res.sendStatus(require("mongoose").connection.readyState === 1 ? 200 : 503),
);
app.get("/", (req, res) => res.send("ApplyIQ API is running"));
app.use((err, req, res, next) => {
  const invalid =
    ["ValidationError", "CastError"].includes(err.name) ||
    [400, 413].includes(err.status);
  res.status(invalid ? 400 : 500).json({
    message: invalid
      ? "Check the supplied fields."
      : "Request failed. Please retry.",
  });
});
if (require.main === module)
  require("./config/db")()
    .then(() => app.listen(process.env.PORT || 5000))
    .catch(() => {
      console.error("Check MongoDB connection and MONGO_DB_NAME=applyiq");
      process.exit(1);
    });
module.exports = app;
