const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    seedOwner: { type: String, select: false, immutable: true },
    weeklyGoal: { type: Number, default: 5, min: 1, max: 500 },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
