import { useState, useRef, useEffect } from "react";
import { Download, X, GripVertical } from "lucide-react";
import { day, short, pretty, statuses, type Job } from "../data";
type Props = { jobs: Job[]; open: (j: Job) => void };
export function Role({ job, open }: { job: Job; open: (j: Job) => void }) {
  return (
    <button className="role" onClick={() => open(job)}>
      <span className="tile">{job.company.slice(0, 2).toUpperCase()}</span>
      <span>
        {job.position}
        <small>{job.company}</small>
      </span>
    </button>
  );
}
const fields = {
  company: "Company",
  position: "Job title",
  location: "Location",
  arrangement: "Work arrangement",
  employmentType: "Employment type",
  salary: "Salary",
  currency: "Currency",
  url: "Job posting URL",
  source: "Application source",
  status: "Status",
  dateApplied: "Application date",
  interviewDate: "Interview date",
  followUpDate: "Follow-up date",
  deadline: "Deadline",
  notes: "Notes",
};
const keys = Object.keys(fields) as (keyof typeof fields)[];
const dates = ["dateApplied", "interviewDate", "followUpDate", "deadline"];
function download(rows: Job[]) {
  const quote = (v: unknown) =>
    '"' +
    String(v ?? "")
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const csv = [Object.values(fields), ...rows.map((j) => keys.map((k) => j[k]))]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv" }),
  );
  link.download = "ApplyIQ.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Applications({ jobs, open }: Props) {
  const [q, query] = useState(""),
    [filter, setFilter] = useState(""),
    [sort, setSort] = useState("Newest"),
    [page, setPage] = useState(0);
  const rows = jobs.filter(
    (j) =>
      (!filter || j.status === filter) &&
      [j.company, j.position, j.location, j.source]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  rows.sort((a, b) =>
    sort === "Company"
      ? a.company.localeCompare(b.company)
      : sort === "Job title"
        ? a.position.localeCompare(b.position)
        : sort === "Status"
          ? a.status.localeCompare(b.status)
          : short(b.dateApplied).localeCompare(short(a.dateApplied)) *
            (sort === "Newest" ? 1 : -1),
  );
  const last = Math.max(0, Math.ceil(rows.length / 10) - 1),
    p = Math.min(page, last);
  return (
    <section className="panel">
      <div className="tools" onChange={() => setPage(0)}>
        <input
          aria-label="Search applications"
          placeholder="Search jobs or companies"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <select
          aria-label="Filter status"
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Sort by" onChange={(e) => setSort(e.target.value)}>
          {["Newest", "Oldest", "Company", "Job title", "Status"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          className="outline"
          disabled={!rows.length}
          onClick={() => download(rows)}
        >
          <Download />
          Export CSV
        </button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Role & company",
                "Location",
                "Status",
                "Applied",
                "Follow-up",
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(p * 10, p * 10 + 10).map((j) => (
              <tr key={j._id}>
                <td>
                  <Role job={j} open={open} />
                </td>
                <td>{j.location || "—"}</td>
                <td>
                  <span className={"badge " + j.status}>{j.status}</span>
                </td>
                <td>{pretty(j.dateApplied)}</td>
                <td>{pretty(j.followUpDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p>No matching applications.</p>}
      <div className="row">
        <small>
          {rows.length} results · Page {p + 1} of {last + 1}
        </small>
        <button disabled={!p} onClick={() => setPage(p - 1)}>
          Previous
        </button>
        <button disabled={p >= last} onClick={() => setPage(p + 1)}>
          Next
        </button>
      </div>
    </section>
  );
}
export function Board({
  jobs,
  open,
  move,
}: Props & { move: (j: Job, s: string) => void }) {
  return (
    <div className="board">
      {statuses.map((s) => {
        const group = jobs.filter((j) => j.status === s);
        return (
          <section
            key={s}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const j = jobs.find(
                (j) => j._id === e.dataTransfer.getData("text/plain"),
              );
              if (j && j.status !== s) move(j, s);
            }}
          >
            <h2>
              {s} · {group.length}
            </h2>
            {!group.length && <p>Drop a job here</p>}
            {group.map((j) => (
              <article
                className="panel"
                key={j._id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", j._id)}
              >
                <GripVertical />
                <Role job={j} open={open} />
                <small>Applied {pretty(j.dateApplied)}</small>
                {eventsFor(j)}
                <select
                  aria-label={"Move " + j.position}
                  value={s}
                  onChange={(e) => move(j, e.target.value)}
                >
                  {statuses.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
function eventsFor(j: Job) {
  return (["deadline", "interviewDate", "followUpDate"] as const).map(
    (k) =>
      j[k] && (
        <small key={k}>
          {fields[k]} · {pretty(j[k])}
        </small>
      ),
  );
}
export function Editor({
  job,
  close,
  save,
  busy,
  error,
}: {
  job: Partial<Job>;
  close: () => void;
  save: (data: Partial<Job> | null) => void;
  busy: boolean;
  error: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, set] = useState(job._id ? "view" : "edit");
  const [status, change] = useState(job.status || "Applied");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Application"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <h2>
          {mode === "delete"
            ? "Delete application?"
            : !job._id
              ? "New application"
              : mode === "edit"
                ? "Edit application"
                : job.position}
        </h2>
        <button disabled={busy} aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {mode === "delete" ? (
        <>
          <p>
            Remove {job.position} at {job.company} and its reminders
            permanently?
          </p>
          <div className="row">
            <button disabled={busy} onClick={() => set("view")}>
              Cancel
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() => save(null)}
            >
              Confirm deletion
            </button>
          </div>
        </>
      ) : mode === "view" ? (
        <>
          <dl className="formgrid">
            {keys.map((k) => (
              <div key={k}>
                <dt>{fields[k]}</dt>
                <dd>
                  {dates.includes(k) ? (
                    pretty(String(job[k] || ""))
                  ) : k === "url" &&
                    job.url &&
                    /^https?:\/\//i.test(job.url) ? (
                    <a href={job.url} target="_blank" rel="noreferrer">
                      Open posting
                    </a>
                  ) : (
                    (job[k] ?? "—")
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="row">
            <button className="danger" onClick={() => set("delete")}>
              Delete
            </button>
            <button className="primary" onClick={() => set("edit")}>
              Edit application
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            save(
              Object.fromEntries(
                Object.entries(data).map(([k, v]) => [
                  k,
                  k === "salary"
                    ? v
                      ? Number(v)
                      : null
                    : dates.includes(k)
                      ? v || null
                      : v,
                ]),
              ),
            );
          }}
        >
          <div className="formgrid">
            {keys.map((k) => (
              <label key={k}>
                {fields[k]}
                {k === "notes" ? (
                  <textarea
                    name={k}
                    defaultValue={job.notes}
                    maxLength={10000}
                  />
                ) : k === "status" || k === "arrangement" ? (
                  <select
                    name={k}
                    defaultValue={k === "status" ? status : job[k]}
                    onChange={(e) => {
                      if (k === "status") change(e.target.value);
                    }}
                  >
                    {(k === "status"
                      ? statuses
                      : ["", "Remote", "Hybrid", "On-site"]
                    ).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    name={k}
                    type={
                      dates.includes(k)
                        ? "date"
                        : k === "url"
                          ? "url"
                          : k === "salary"
                            ? "number"
                            : "text"
                    }
                    step="any"
                    min={k === "salary" ? 0 : undefined}
                    required={["company", "position", "currency"].includes(k)}
                    pattern={k === "currency" ? "[A-Z]{3}" : undefined}
                    disabled={k === "dateApplied" && status === "Saved"}
                    defaultValue={
                      dates.includes(k)
                        ? short(String(job[k] || "")) ||
                          (k === "dateApplied" ? day() : "")
                        : (job[k] ?? (k === "currency" ? "ZAR" : ""))
                    }
                  />
                )}
              </label>
            ))}
          </div>
          <button className="primary" disabled={busy}>
            Save application
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
