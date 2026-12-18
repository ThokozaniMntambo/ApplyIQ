require("dotenv").config({ quiet: true });
const mongoose = require("mongoose"),
  User = require("./models/User"),
  Application = require("./models/Application");
async function seed() {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12 || Buffer.byteLength(password) > 72)
    throw Error();
  await require("./config/db")();
  await User.init();
  const demo = require("./config/demo");
  const { email } = demo;
  const identity = { ...demo, _id: new mongoose.Types.ObjectId(demo._id) };
  const existing = await User.collection.findOne({ email });
  if (
    existing &&
    (!existing._id.equals(identity._id) ||
      existing.seedOwner !== identity.seedOwner)
  ) {
    console.error(
      "Demo email already belongs to another account. No changes made.",
    );
    throw Error();
  }
  // Require all three identifiers on every write. A conflicting ID fails closed.
  const bcrypt = require("bcryptjs");
  const hash =
    existing && (await bcrypt.compare(password, existing.password))
      ? existing.password
      : await bcrypt.hash(password, 12);
  const now = new Date();
  await User.collection.updateOne(
    identity,
    {
      $set: {
        name: "Sam Khumalo",
        password: hash,
        weeklyGoal: 8,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );
  const date = (n, month = 0) =>
    new Date(
      Date.UTC(
        now.getFullYear(),
        now.getMonth() - month,
        month ? 1 + n : now.getDate() + n,
      ),
    );
  const companies = [
    "Copper Finch",
    "Dune Harbour",
    "Blue Kloof",
    "Fynbos Labs",
    "Cedar Vale",
    "Cape Orbit",
    "Marula Works",
    "Amber Kite",
    "River Fern",
    "Indigo Peak",
    "Sunbird Stack",
    "Ocean Loom",
  ];
  // Keep legacy unique reference and (user, vacancy) indexes intact.
  await Application.collection.bulkWrite(
    Array.from({ length: 36 }, (_, i) => {
      const status = [
        "Interview",
        "Applied",
        "Saved",
        "Offer",
        "Rejected",
        "Applied",
        "Withdrawn",
        "Applied",
        "Interview",
      ][i % 9];
      const job = {
        user: identity._id,
        company: companies[i % 12],
        position: [
          "Frontend Developer",
          "Software Engineer",
          "Platform Engineer",
        ][Math.floor(i / 12)],
        status,
        location: ["Durban", "Cape Town", "Johannesburg"][i % 3],
        arrangement: ["Remote", "Hybrid", "On-site"][i % 3],
        source: ["Referral", "LinkedIn", "Careers page", "Job board"][i % 4],
        dateApplied:
          status === "Saved"
            ? null
            : i < 11
              ? date(-i)
              : date((i % 5) * 5, Math.floor((i - 6) / 5)),
        interviewDate: status === "Interview" ? date((i % 7) + 1) : null,
        deadline: status === "Saved" ? date((i % 12) + 1) : null,
        followUpDate: status === "Applied" ? date(5 - (i % 10)) : null,
        followUpDone: i === 7,
        interviewDone: false,
        salary: 320000 + i * 8000,
        currency: "ZAR",
        employmentType: i % 4 ? "Full-time" : "Contract",
        notes: "Fictional role for interview preparation.",
      };
      const _id = new mongoose.Types.ObjectId(
        "ac76f951e21b520dac8877" + i.toString(16).padStart(2, "0"),
      );
      return {
        updateOne: {
          filter: { _id, user: identity._id },
          update: {
            $set: {
              ...job,
              vacancy: _id,
              reference: "applyiq-demo-" + _id,
              updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
          },
          upsert: true,
        },
      };
    }),
  );
  console.log("Seeded 36 fictional applications for", email);
}
seed()
  .catch(() => {
    console.error(
      "Seed failed. Check MONGO_URI and DEMO_PASSWORD (12 characters minimum, 72 bytes maximum).",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
