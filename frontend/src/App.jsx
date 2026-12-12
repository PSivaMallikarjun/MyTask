import { useEffect, useState } from "react";
import { api } from "./api.js";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [next, setNext] = useState(null);
  const [text, setText] = useState("");
  const [goal, setGoal] = useState("");
  const [followups, setFollowups] = useState([]);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState("");

  const refresh = async () => {
    try {
      const [t, f, i] = await Promise.all([api.tasks(), api.followups(), api.insights()]);
      setTasks(t.tasks);
      setNext(t.next);
      setFollowups(f.followups);
      setInsights(i);
    } catch (e) {
      setError(String(e));
    }
  };

  useEffect(() => { refresh(); }, []);

  const run = async (fn) => {
    setError("");
    try { await fn(); await refresh(); } catch (e) { setError(String(e)); }
  };

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", fontFamily: "system-ui, sans-serif", padding: "0 1rem" }}>
      <h1>MyTask</h1>
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <section>
        <input value={text} onChange={(e) => setText(e.target.value)}
          placeholder="e.g. remind me to call the supplier Friday" style={{ width: "70%", padding: 8 }} />
        <button style={{ padding: 8, marginLeft: 8 }}
          onClick={() => run(async () => { if (text.trim()) { await api.capture(text); setText(""); } })}>
          Add
        </button>
      </section>

      {next && (
        <section style={{ background: "#f2f7ff", padding: 12, borderRadius: 8, marginTop: 16 }}>
          <strong>Suggested next:</strong> {next.title}{next.due && <span> (due {next.due})</span>}
        </section>
      )}

      <section>
        <h2>Tasks</h2>
        {tasks.length === 0 && <p>Nothing open. Add something above.</p>}
        <ul>
          {tasks.map((t) => (
            <li key={t.id} style={{ margin: "6px 0" }}>
              {t.title} {t.due && <small>· due {t.due}</small>}{" "}
              <button onClick={() => run(() => api.done(t.id))}>Done</button>{" "}
              <button onClick={() => run(() => api.proposeFollowup(t.id))}>Draft follow-up</button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Break a goal into steps</h2>
        <input value={goal} onChange={(e) => setGoal(e.target.value)}
          placeholder="e.g. launch the newsletter" style={{ width: "70%", padding: 8 }} />
        <button style={{ padding: 8, marginLeft: 8 }}
          onClick={() => run(async () => { if (goal.trim()) { await api.goal(goal); setGoal(""); } })}>
          Plan
        </button>
      </section>

      <section>
        <h2>Awaiting your approval</h2>
        {followups.length === 0 && <p>No drafts waiting.</p>}
        {followups.map((f) => (
          <div key={f.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 10, margin: "8px 0" }}>
            <p>{f.draft}</p>
            <button onClick={() => run(() => api.approve(f.id))}>Approve</button>{" "}
            <button onClick={() => run(() => api.reject(f.id))}>Reject</button>
          </div>
        ))}
      </section>

      {insights && (
        <section>
          <h2>What I've learned</h2>
          <p>Completed tasks: {insights.completed_count}</p>
          <p>Most productive hour: {insights.peak_hour ?? "not enough history yet"}</p>
        </section>
      )}
    </main>
  );
}
