import axios from "axios";
export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : "/api"),
  timeout: 15000,
});
export const message = (err: unknown) =>
  axios.isAxiosError(err) && typeof err.response?.data?.message === "string"
    ? err.response.data.message
    : "Could not reach ApplyIQ. Please try again.";
export const statuses = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];
export type Job = {
  _id: string;
  company: string;
  position: string;
  status: string;
  dateApplied?: string | null;
  interviewDate?: string | null;
  deadline?: string | null;
  followUpDate?: string | null;
  interviewDone?: boolean;
  followUpDone?: boolean;
  location?: string;
  arrangement?: string;
  employmentType?: string;
  salary?: number | null;
  currency?: string;
  url?: string;
  source?: string;
  notes?: string;
};
export function day(offset = 0, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const short = (s?: string | null) => s?.slice(0, 10) || "";
export const pretty = (s?: string | null) =>
  s
    ? new Date(short(s) + "T12:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export function events(jobs: Job[]) {
  return jobs
    .flatMap((job) => [
      {
        job,
        date: short(job.interviewDate),
        label: "Interview",
        key: "interviewDone" as const,
      },
      {
        job,
        date: short(job.followUpDate),
        label: "Follow-up",
        key: "followUpDone" as const,
      },
      { job, date: short(job.deadline), label: "Deadline", key: null },
    ])
    .filter((e) => e.date)
    .sort((a, b) => a.date.localeCompare(b.date));
}
export const pages = [
  "Overview",
  "Applications",
  "Job Board",
  "Analytics",
  "Calendar",
  "Reminders",
  "Settings",
];
