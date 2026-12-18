const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.id === require("../config/demo")._id)
        return require("../demo").authorize(decoded, req, res, next);
      if (typeof decoded.id !== "string" || decoded.sid) throw Error();
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user)
        return res.status(401).json({ message: "Session expired" });
      next();
    } else {
      res.status(401).json({ message: "Not authorized, no token" });
    }
  } catch (error) {
    res.status(401).json({ message: "Not authorized, token failed" });
  }
};

module.exports = { protect };
