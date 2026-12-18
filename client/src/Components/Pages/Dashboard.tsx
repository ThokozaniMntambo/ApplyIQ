import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Columns3,
  ChartColumn,
  CalendarDays,
  Bell,
  Settings,
  LogOut,
  Plus,
  Menu,
} from "lucide-react";
import { useAuth } from "../Context/AuthContext";
import { api, pages, message, type Job } from "../../data";
import { Applications, Board, Editor } from "../Applications";
import Insights from "../Insights";
import Schedule from "../Schedule";
import { Logo } from "../Navbar";
import axios from "axios";
export function Sidebar({
  page,
  choose,
}: {
  page: number;
  choose: (i: number) => void;
}) {
  return (
    <aside>
      <Logo />
      {pages.map((p, i) => {
        const Icon = [
          LayoutDashboard,
          BriefcaseBusiness,
          Columns3,
          ChartColumn,
          CalendarDays,
          Bell,
          Settings,
        ][i];
        return (
          <button
            aria-current={page === i ? "page" : undefined}
            key={p}
            onClick={() => choose(i)}
          >
            <Icon />
            {p}
          </button>
        );
      })}
    </aside>
  );
}
export default function Dashboard() {
  const { user, logout } = useAuth();
  const [page, choose] = useState(0),
    [menu, show] = useState(false),
    [jobs, set] = useState<Job[]>(),
    [goal, target] = useState(5),
    [job, edit] = useState<Partial<Job> | null>(null),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [notice, notify] = useState("");
  const token = user?.token;
  useEffect(() => {
    let live = true;
    const config = { headers: { Authorization: "Bearer " + token } };
    Promise.all([
      api.get<Job[]>("/applications", config),
      api.get<number>("/goal", config),
    ])
      .then(([a, g]) => {
        if (live) {
          set(a.data);
          target(g.data);
        }
      })
      .catch((err) => {
        if (live) {
          if (axios.isAxiosError(err) && err.response?.status === 401) logout();
          else warn(message(err));
        }
      });
    return () => {
      live = false;
    };
  }, [token, logout]);
  async function save(j: Partial<Job>, data: Partial<Job> | null, n?: number) {
    if (busy) return;
    lock(true);
    warn("");
    notify("");
    const config = { headers: { Authorization: "Bearer " + token } };
    try {
      if (n !== undefined) {
        target((await api.put("/goal", { weeklyGoal: n }, config)).data);
        notify("Weekly goal saved.");
        return;
      }
      const path = "/applications/" + j._id;
      if (!data) {
        await api.delete(path, config);
        set((rows) => rows?.filter((r) => r._id !== j._id));
      } else {
        const result = (
          j._id
            ? await api.put<Job>(path, data, config)
            : await api.post<Job>("/applications", data, config)
        ).data;
        set((rows) =>
          j._id
            ? rows?.map((r) => (r._id === j._id ? result : r))
            : [result, ...(rows || [])],
        );
      }
      edit(null);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) logout();
      else warn(message(err));
    } finally {
      lock(false);
    }
  }
  function open(j: Job | Partial<Job>) {
    warn("");
    edit(j);
  }
  return (
    <div className={"shell " + (menu ? "expanded" : "")}>
      <Sidebar
        page={page}
        choose={(i) => {
          choose(i);
          show(false);
          notify("");
        }}
      />
      <main className="workspace">
        <header>
          <button
            className="mobile"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => show(!menu)}
          >
            <Menu />
          </button>
          <div className="account">
            <span className="tile">{user?.name[0]}</span>
            {user?.name}
            <button aria-label="Sign out" onClick={logout}>
              <LogOut />
            </button>
          </div>
        </header>
        <div className="content">
          <div className="row">
            <h1>{pages[page]}</h1>
            <button
              className="primary"
              disabled={!jobs || busy}
              onClick={() => open({})}
            >
              <Plus />
              New Application
            </button>
          </div>
          {user?.demo && (
            <p>
              30-minute demo ? Changes are temporary. Use fictional details
              only.
            </p>
          )}
          {error && !job && (
            <p role="alert">
              {error} <button onClick={() => location.reload()}>Reload</button>
            </p>
          )}
          {!jobs ? (
            !error && <p role="status">Loading workspace…</p>
          ) : (
            <>
              {(page === 0 || page === 3) && (
                <Insights
                  jobs={jobs}
                  goal={goal}
                  open={open}
                  analytics={page === 3}
                />
              )}
              {page === 1 && <Applications jobs={jobs} open={open} />}
              {page === 2 && (
                <Board
                  jobs={jobs}
                  open={open}
                  move={(j, status) => save(j, { status })}
                />
              )}
              {(page === 4 || page === 5) && (
                <Schedule
                  calendar={page === 4}
                  jobs={jobs}
                  open={open}
                  toggle={save}
                />
              )}
              {page === 6 && (
                <form
                  className="panel stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(
                      {},
                      null,
                      Number(new FormData(e.currentTarget).get("goal")),
                    );
                  }}
                >
                  <h2>{user?.name}</h2>
                  <small>{user?.email}</small>
                  <label>
                    Weekly application goal
                    <input
                      name="goal"
                      type="number"
                      min="1"
                      max="500"
                      required
                      defaultValue={goal}
                    />
                  </label>
                  <button className="primary" disabled={busy}>
                    Save goal
                  </button>
                  <p role="status">{notice}</p>
                </form>
              )}
            </>
          )}
          {job && (
            <Editor
              job={job}
              close={() => {
                edit(null);
                warn("");
              }}
              save={(data) => save(job, data)}
              error={error}
              busy={busy}
            />
          )}
        </div>
      </main>
    </div>
  );
}
