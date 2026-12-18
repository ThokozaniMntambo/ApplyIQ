import {
  BriefcaseBusiness,
  Bookmark,
  Send,
  MessagesSquare,
  Trophy,
  CircleX,
  ChartNoAxesCombined,
} from "lucide-react";
import { day, short, pretty, statuses, events, type Job } from "../data";
import { Role } from "./Applications";
const colors = [
  "#91a3be",
  "#3568ed",
  "#8660db",
  "#139779",
  "#df6374",
  "#e1a34e",
];
function Bars({ values }: { values: [string, number][] }) {
  const max = Math.max(1, ...values.map((v) => v[1]));
  return (
    <div className="bars">
      {values.map(([name, n]) => (
        <div key={name}>
          <small>{n}</small>
          <i style={{ height: (110 * n) / max }} />
          <small>{name}</small>
        </div>
      ))}
    </div>
  );
}
export default function Insights({
  jobs,
  goal,
  open,
  analytics = false,
}: {
  jobs: Job[];
  goal: number;
  open: (j: Job) => void;
  analytics?: boolean;
}) {
  const count = (s: string) => jobs.filter((j) => j.status === s).length;
  const submitted = jobs.filter((j) => j.status !== "Saved");
  const rate = (n: number) =>
    Math.round((n * 100) / (submitted.length || 1)) + "%";
  const monday = -((new Date().getDay() + 6) % 7);
  const total = (from: string, to: string) =>
    submitted.filter(
      (j) =>
        short(j.dateApplied) >= from &&
        short(j.dateApplied) < to &&
        short(j.dateApplied) <= day(),
    ).length;
  const week = total(day(monday), day(monday + 7));
  const upcoming = events(jobs)
    .filter(
      (e) =>
        e.key === "interviewDone" && !e.job.interviewDone && e.date >= day(),
    )
    .slice(0, 4);
  const sources = [...new Set(submitted.map((j) => j.source || "Unspecified"))];
  const response = rate(
    count("Interview") + count("Offer") + count("Rejected"),
  );
  const metrics = analytics
    ? ["Interview conversion", "Offer conversion", "Response rate"]
    : [
        "Total applications",
        "Saved jobs",
        "Active",
        "Interviews",
        "Offers",
        "Rejections",
        "Response rate",
      ];
  const values = analytics
    ? [
        rate(count("Interview") + count("Offer")),
        rate(count("Offer")),
        response,
      ]
    : [
        submitted.length,
        count("Saved"),
        count("Applied") + count("Interview"),
        count("Interview"),
        count("Offer"),
        count("Rejected"),
        response,
      ];
  let sum = 0;
  const stops = statuses.map((s, i) => {
    const start = sum;
    sum += (count(s) * 100) / (jobs.length || 1);
    return colors[i] + " " + start + "% " + sum + "%";
  });
  return (
    <>
      <div className="metrics">
        {metrics.map((m, i) => {
          const Icon = [
            BriefcaseBusiness,
            Bookmark,
            Send,
            MessagesSquare,
            Trophy,
            CircleX,
            ChartNoAxesCombined,
          ][i];
          return (
            <article className="panel" key={m}>
              <Icon />
              <small>{m}</small>
              <strong>{values[i]}</strong>
            </article>
          );
        })}
      </div>
      {analytics && (
        <p>
          Rates use all non-saved applications, including withdrawals. Interview
          conversion counts current interviews and offers. Offer conversion
          counts offers. Responses include interviews, offers and rejections.
          These are current status estimates.
        </p>
      )}
      {!jobs.length && (
        <p>Add your first application to start tracking progress.</p>
      )}
      <div className="grid">
        <article className="panel">
          <h2>Weekly activity</h2>
          <small>Applications submitted · week of {pretty(day(monday))}</small>
          <Bars
            values={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
              (name, i) => [name, total(day(monday + i), day(monday + i + 1))],
            )}
          />
        </article>
        <article className="panel">
          <h2>Application status</h2>
          <div className="distribution">
            <div
              className="ring"
              style={{
                background: jobs.length
                  ? "conic-gradient(" + stops.join(",") + ")"
                  : "#edf1f7",
              }}
            >
              <strong>{jobs.length}</strong>
            </div>
            <div>
              {statuses.map((s, i) => (
                <small key={s}>
                  <i style={{ background: colors[i] }} />
                  {s} <b>{count(s)}</b>
                </small>
              ))}
            </div>
          </div>
        </article>
        {analytics ? (
          <>
            <article className="panel">
              <h2>Applications over time</h2>
              <small>Monthly totals · last six months</small>
              <Bars
                values={Array.from({ length: 6 }, (_, i) => {
                  const now = new Date(),
                    d = new Date(now.getFullYear(), now.getMonth() + i - 5, 1);
                  return [
                    d.toLocaleString("en", { month: "short" }),
                    total(
                      day(0, d),
                      day(0, new Date(d.getFullYear(), d.getMonth() + 1, 1)),
                    ),
                  ];
                })}
              />
            </article>
            <article className="panel">
              <h2>Applications by source</h2>
              {!sources.length && <p>No submissions yet.</p>}
              {sources.map((s) => (
                <div className="row" key={s}>
                  {s}
                  <b>
                    {
                      submitted.filter((j) => (j.source || "Unspecified") === s)
                        .length
                    }
                  </b>
                </div>
              ))}
            </article>
          </>
        ) : (
          <>
            <article className="panel">
              <h2>Recent applications</h2>
              {!jobs.length && <p>No jobs yet.</p>}
              {jobs.slice(0, 5).map((j) => (
                <div className="row" key={j._id}>
                  <Role job={j} open={open} />
                  <span className={"badge " + j.status}>{j.status}</span>
                </div>
              ))}
            </article>
            <div className="stack">
              <article className="panel">
                <h2>Weekly goal</h2>
                <strong>
                  {week} / {goal}
                </strong>
                <progress value={week} max={goal} />
                <small>
                  {week >= goal
                    ? "Goal complete"
                    : goal - week + " more applications this week"}
                </small>
              </article>
              <article className="panel">
                <h2>Upcoming interviews</h2>
                {!upcoming.length && <p>No upcoming interviews.</p>}
                {upcoming.map((e) => (
                  <div className="row" key={e.job._id}>
                    <Role job={e.job} open={open} />
                    <small>{pretty(e.date)}</small>
                  </div>
                ))}
              </article>
            </div>
          </>
        )}
      </div>
    </>
  );
}
