import TryDemo from "../TryDemo";
import { Link } from "react-router-dom";
import { ArrowRight, Columns3, ChartColumn, Bell } from "lucide-react";
import { Sidebar } from "./Dashboard";
import Insights from "../Insights";
import { day } from "../../data";
import { Logo } from "../Navbar";
export default function Landing() {
  const sample = Array.from({ length: 18 }, (_, i) => ({
    _id: String(i),
    position: ["Frontend Developer", "UX Engineer", "Product Designer"][i % 3],
    company: ["Cedar Vale", "Cape Orbit", "Marula Works"][i % 3],
    status: [
      "Interview",
      "Applied",
      "Offer",
      "Saved",
      "Applied",
      "Rejected",
      "Applied",
    ][i % 7],
    dateApplied: day(-Math.floor(i / 2)),
  }));
  return (
    <main className="landing">
      <section className="hero">
        <div>
          <b className="eyebrow">JOB APPLICATION TRACKER</b>
          <h1>
            Your job search,
            <br />
            <em>in one place.</em>
          </h1>
          <p>
            Organise applications, plan your next follow-up and see which
            opportunities are moving forward.
          </p>
          <div className="tools">
            <Link className="primary" to="/register">
              Get started <ArrowRight />
            </Link>
            <TryDemo />
            <a className="outline" href="#how">
              How it works
            </a>
          </div>
        </div>
        <figure>
          <div className="preview" inert>
            <div className="shell">
              <Sidebar page={0} choose={() => {}} />
              <div className="content">
                <div className="row">
                  <h1>Overview</h1>
                  <span className="primary">+ New Application</span>
                </div>
                <Insights jobs={sample} goal={8} open={() => {}} />
              </div>
            </div>
          </div>
          <figcaption>Dashboard preview · fictional sample data</figcaption>
        </figure>
      </section>
      <section id="features">
        <h2>Keep track of every opportunity</h2>
        <div className="features">
          {[Columns3, Bell, ChartColumn].map((Icon, i) => (
            <article className="panel" key={i}>
              <Icon />
              <h3>
                {["Job board", "In-app reminders", "Search analytics"][i]}
              </h3>
              <p>
                {
                  [
                    "Move roles from saved to applied, through interviews and offers.",
                    "Review upcoming interviews and overdue follow-ups on your calendar.",
                    "Compare sources, response rates and weekly progress.",
                  ][i]
                }
              </p>
            </article>
          ))}
        </div>
      </section>
      <section id="how">
        <h2>How ApplyIQ works</h2>
        <div className="features">
          {[
            "Save a job with its posting link and deadline.",
            "Update its status and schedule your next step.",
            "Review your results and set a weekly goal.",
          ].map((s, i) => (
            <p key={s}>
              <b>0{i + 1}</b> {s}
            </p>
          ))}
        </div>
      </section>
      <footer>
        <Logo />
        <Link to="/login">Sign in</Link>
        <a href="#features">Features</a>
      </footer>
    </main>
  );
}
