const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    company: {
      type: String,
      trim: true,
      required: true,
    },
    // Older databases enforce unique reference and (user, vacancy) indexes.
    // Only populate new records, leaving existing applications untouched.
    reference: { type: String, select: false },
    vacancy: { type: mongoose.Schema.Types.ObjectId, select: false },
    position: {
      type: String,
      trim: true,
      required: true,
    },
    status: {
      type: String,
      trim: true,
      enum: ["Saved", "Applied", "Interview", "Offer", "Rejected", "Withdrawn"],
      default: "Applied",
    },
    dateApplied: {
      type: Date,
      default: Date.now,
    },
    location: String,
    employmentType: String,
    source: String,
    arrangement: { type: String, enum: ["", "Remote", "Hybrid", "On-site"] },
    salary: { type: Number, min: 0 },
    currency: { type: String, default: "ZAR", match: /^[A-Z]{3}$/ },
    url: {
      type: String,
      validate: (v) => !v || (URL.canParse(v) && /^https?:\/\//i.test(v)),
    },
    interviewDate: Date,
    followUpDate: Date,
    deadline: Date,
    interviewDone: Boolean,
    followUpDone: Boolean,
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true },
);

applicationSchema.pre("validate", function () {
  if (this.isNew) {
    this.reference ??= "applyiq-" + this._id;
    this.vacancy ??= this._id;
  }
});

module.exports = mongoose.model("Application", applicationSchema);
