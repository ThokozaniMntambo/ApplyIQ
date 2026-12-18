const Application = require("../models/Application");
const scope = (req) => ({ user: req.user._id, _id: req.params.id });
const dates = ["dateApplied", "interviewDate", "followUpDate", "deadline"];
const fields = [
  "company",
  "position",
  "status",
  "notes",
  "location",
  "arrangement",
  "employmentType",
  "currency",
  "url",
  "source",
];
function valid(body) {
  return (
    body &&
    Object.keys(body).length &&
    Object.entries(body).every(([k, v]) => {
      if (dates.includes(k))
        return (
          v === null ||
          (typeof v === "string" &&
            /^\d{4}-\d\d-\d\d(T.*)?$/.test(v) &&
            Number.isFinite(Date.parse(v)) &&
            new Date(v.slice(0, 10)).toISOString().startsWith(v.slice(0, 10)))
        );
      if (k === "salary") return v === null || (Number.isFinite(v) && v >= 0);
      if (["interviewDone", "followUpDone"].includes(k))
        return typeof v === "boolean";
      return (
        fields.includes(k) &&
        typeof v === "string" &&
        v.length <= (k === "notes" ? 10000 : k === "url" ? 2048 : 250)
      );
    })
  );
}
exports.getApplications = async (req, res) =>
  res.json(
    req.demo?.jobs ??
      (await Application.find({ user: req.user._id }).sort({ createdAt: -1 })),
  );
async function save(req, res, create) {
  if (!valid(req.body))
    return res.status(400).json({ message: "Invalid application fields." });
  const jobs = req.demo?.jobs;
  const index = jobs?.findIndex((j) => String(j._id) === req.params.id);
  if (jobs && create && jobs.length >= 50)
    return res
      .status(429)
      .json({ message: "Demo limited to 50 applications." });
  const job = create
    ? new Application({ user: req.user._id })
    : jobs
      ? index < 0
        ? null
        : Application.hydrate({ ...jobs[index], user: req.user._id })
      : await Application.findOne(scope(req));
  if (!job) return res.status(404).json({ message: "Application not found" });
  const old = job.status;
  for (const key of ["interviewDate", "followUpDate"]) {
    if (
      key in req.body &&
      String(job[key]?.toISOString().slice(0, 10) || "") !==
        (req.body[key] || "").slice(0, 10)
    )
      job[key.replace("Date", "Done")] = false;
  }
  job.set(req.body);
  if (job.status === "Saved") job.dateApplied = null;
  else if (!job.dateApplied || (old === "Saved" && !req.body.dateApplied))
    job.dateApplied = new Date();
  if (jobs) {
    const error = job.validateSync();
    if (error) throw error;
    const value = job.toObject();
    delete value.user;
    delete value.reference;
    delete value.vacancy;
    if (create) jobs.unshift(value);
    else jobs[index] = value;
    return res.status(create ? 201 : 200).json(value);
  }
  await job.save();
  res.status(create ? 201 : 200).json(job);
}
exports.createApplication = (req, res) => save(req, res, true);
exports.updateApplication = (req, res) => save(req, res, false);
exports.deleteApplication = async (req, res) => {
  const jobs = req.demo?.jobs;
  const index = jobs?.findIndex((j) => String(j._id) === req.params.id);
  const job = jobs
    ? index >= 0 && jobs.splice(index, 1)[0]
    : await Application.findOneAndDelete(scope(req));
  res
    .status(job ? 200 : 404)
    .json({ message: job ? "Application deleted" : "Application not found" });
};
