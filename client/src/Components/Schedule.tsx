import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { day, pretty, events, type Job } from "../data";
export default function Schedule({
  jobs,
  open,
  toggle,
  calendar,
}: {
  jobs: Job[];
  open: (j: Job) => void;
  toggle: (j: Job, data: Partial<Job>) => void;
  calendar: boolean;
}) {
  const [offset, set] = useState(0),
    [selected, select] = useState("");
  const now = new Date(),
    first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const all = events(jobs);
  const list = all.filter((e) =>
    calendar ? e.date.startsWith(selected || day(0, first).slice(0, 7)) : e.key,
  );
  return (
    <section className="panel">
      {calendar && (
        <>
          <div className="row">
            <button
              aria-label="Previous month"
              onClick={() => {
                set(offset - 1);
                select("");
              }}
            >
              <ChevronLeft />
            </button>
            <h2>
              {first.toLocaleString("en", { month: "long", year: "numeric" })}
            </h2>
            <button
              aria-label="Next month"
              onClick={() => {
                set(offset + 1);
                select("");
              }}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="month">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((s) => (
              <small key={s}>{s}</small>
            ))}
            {Array.from(
              {
                length: new Date(
                  first.getFullYear(),
                  first.getMonth() + 1,
                  0,
                ).getDate(),
              },
              (_, i) => {
                const date = day(i, first),
                  items = all.filter((e) => e.date === date);
                return (
                  <button
                    key={date}
                    style={{
                      gridColumnStart: i
                        ? undefined
                        : ((first.getDay() + 6) % 7) + 1,
                    }}
                    aria-pressed={date === selected}
                    onClick={() => select(date === selected ? "" : date)}
                  >
                    {i + 1}
                    {date === day() ? " •" : ""}
                    <small>{items.length || ""}</small>
                  </button>
                );
              },
            )}
          </div>
          <button onClick={() => select("")}>Show full month</button>
        </>
      )}
      {!list.length && <p>No scheduled items.</p>}
      {list.map(({ date, label, key, job }) => (
        <div className="row" key={job._id + label}>
          <button onClick={() => open(job)}>
            {job.company} · {job.position}
          </button>
          <span>
            {label} · {pretty(date)}
          </span>
          {key && (
            <label>
              <input
                type="checkbox"
                checked={!!job[key]}
                onChange={() => toggle(job, { [key]: !job[key] })}
              />
              {job[key] ? "Completed" : date < day() ? "Overdue" : "Pending"}
            </label>
          )}
        </div>
      ))}
    </section>
  );
}
