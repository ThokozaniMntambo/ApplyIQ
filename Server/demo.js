const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");
const demo = require("./config/demo");
const User = require("./models/User");
const Application = require("./models/Application");

const sessions = new Map();
const lifetime = 30 * 60 * 1000;
setInterval(() => {
  for (const [key, session] of sessions)
    if (session.expires <= Date.now()) sessions.delete(key);
}, 60000).unref();

exports.start = async (req, res) => {
  const user = await User.findOne(demo).select("name email weeklyGoal").lean();
  if (!user) return res.status(503).json({ message: "Demo unavailable." });
  const jobs = await Application.find({
    user: user._id,
    reference: /^applyiq-demo-/,
  })
    .select("-user -__v")
    .limit(37)
    .lean();
  if (jobs.length !== 36 || sessions.size >= 200)
    return res
      .status(503)
      .json({ message: "Demo unavailable. Try again later." });
  const sid = randomUUID();
  sessions.set(sid, {
    user,
    jobs,
    remaining: 100,
    requests: 500,
    expires: Date.now() + lifetime,
  });
  const token = jwt.sign({ id: demo._id, sid }, process.env.JWT_SECRET, {
    expiresIn: "30m",
  });
  res.set("Cache-Control", "no-store").json({ ...user, demo: true, token });
};

exports.authorize = (decoded, req, res, next) => {
  const session = sessions.get(decoded.sid);
  if (!session || session.expires <= Date.now())
    return res.status(401).json({ message: "Demo expired. Start a new demo." });
  if (--session.requests < 0)
    return res.status(429).json({ message: "Demo request limit reached." });
  if (req.method !== "GET" && --session.remaining < 0)
    return res.status(429).json({ message: "Demo edit limit reached." });
  req.demo = session;
  req.user = session.user;
  next();
};
