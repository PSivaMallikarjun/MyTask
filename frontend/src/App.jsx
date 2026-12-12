import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const todayStr = () => new Date().toISOString().slice(0, 10);

function DueBadge({ due }) {
  if (!due) return null;
  const today = todayStr();
  if (due < today) return <span className="badge overdue">Overdue · {due}</span>;
  if (due === today) return <span className="badge today">Due today</span>;
  return <span className="badge">Due {due}</span>;
}

// The agent runs a short fixed workflow over the existing API:
// 1. Read tasks  2. Flag overdue work  3. Draft follow-ups for overdue items  4. Pick the next task
async function runAgent(addStep, tasks) {
  addStep("Reading your open tasks", "work");
  await wait(350);
  addStep(`Found ${tasks.length} open ${tasks.length === 1 ? "task" : "tasks"}`, "done");

  const today = todayStr();
  const overdue = tasks.filter((t) => t.due && t.due < today);
  await wait(300);
  addStep(overdue.length ? `${overdue.length} overdue — drafting follow-ups` : "Nothing overdue", "done");

  let drafted = 0;
  for (const t of overdue) {
    await api.proposeFollowup(t.id);
    drafted++;
  }
  if (drafted) {
    await wait(250);
    addStep(`${drafted} follow-up ${drafted === 1 ? "draft" : "drafts"} waiting for your approval`, "done");
  }

  await wait(250);
  const deep = tasks.find((t) => t.energy === "high");
  const pick = deep || tasks[0];
  addStep(pick ? `Suggested next: “${pick.title}”` : "All clear — add something to plan", "done");
  return { drafted };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [next, setNext] = useState(null);
  const [followups, setFollowups] = useState([]);
  const [insights, setInsights] = useState(null);
  const [text, setText] = useState("");
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [online, setOnline] = useState(true);
  const [steps, setSteps] = useState([]);
  const [agentRunning, setAgentRunning] = useState(false);

  const toast = (msg, kind = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  };

  const refresh = async () => {
    try {
      const [t, f, i] = await Promise.all([api.tasks(), api.followups(), api.insights()]);
      setTasks(t.tasks);
      setNext(t.next);
      setFollowups(f.followups);
      setInsights(i);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, []);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast(okMsg);
    } catch (e) {
      toast(e.message || "Something went wrong", "err");
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const addTask = () => {
    const v = text.trim();
    if (!v) return;
    setText("");
    act(() => api.capture(v), "Task captured");
  };

  const planGoal = () => {
    const v = goal.trim();
    if (!v) return;
    setGoal("");
    act(() => api.goal(v), "Goal broken into steps");
  };

  const completeTask = (id) => act(() => api.done(id), "Nice — one less thing");

  const runAgentFlow = async () => {
    setAgentRunning(true);
    setSteps([]);
    const addStep = (label, state) =>
      setSteps((s) => [...s, { id: s.length + 1, label, state }]);
    try {
      const { data } = { data: await api.tasks() };
      const { drafted } = await runAgent(addStep, data.tasks);
      toast(drafted ? `Agent prepared ${drafted} draft${drafted === 1 ? "" : "s"}` : "Agent finished");
    } catch (e) {
      addStep(`Stopped: ${e.message}`, "error");
      toast("Agent could not finish", "err");
    } finally {
      setAgentRunning(false);
      await refresh();
    }
  };

  const stats = useMemo(() => ({
    open: tasks.length,
    done: insights?.completed_count ?? 0,
  }), [tasks, insights]);

  return (
    <>
      <div className="bg">
        <div className="blob a" />
        <div className="blob b" />
        <div className="blob c" />
      </div>

      <div className="app">
        <header className="top">
          <div className="brand">
            <div className="logo">M</div>
            <div>
              <h1>MyTask</h1>
              <p>Your calm, capable task agent</p>
            </div>
          </div>
          <div className="status">
            <span className="dot" style={{ background: online ? "var(--green)" : "var(--red)", boxShadow: `0 0 10px ${online ? "var(--green)" : "var(--red)"}` }} />
            {online ? "Connected" : "Backend offline"}
          </div>
        </header>

        <section className="card">
          <div className="composer">
            <input
              className="field"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              placeholder="remind me to call the supplier Friday…"
            />
            <button className="btn" onClick={addTask} disabled={busy || !text.trim()}>Add task</button>
          </div>
          <div className="kbd">Press <b>Enter</b> to add · just type naturally, dates are understood</div>
        </section>

        <section className="card agent">
          <div>
            <div className="agent-title">
              <span className="pulse" /> Agent
            </div>
            <div className="agent-sub">Reviews your list, flags what's overdue, and drafts follow-ups for you to approve.</div>
          </div>
          <button className="btn good" onClick={runAgentFlow} disabled={agentRunning || !online}>
            {agentRunning ? "Working…" : "Run agent"}
          </button>
          {steps.length > 0 && (
            <div className="steps" style={{ width: "100%" }}>
              {steps.map((s) => (
                <div key={s.id} className="step">
                  {s.state === "work" ? <span className="spin" /> : <span className="tick">{s.state === "error" ? "✕" : "✓"}</span>}
                  {s.label}
                </div>
              ))}
            </div>
          )}
        </section>

        {next && (
          <section className="card hero">
            <div className="hero-row">
              <div>
                <div className="hero-tag">Next up</div>
                <div className="hero-title">{next.title}</div>
                <div className="badges">
                  <DueBadge due={next.due} />
                  {next.energy === "high" && <span className="badge deep">Deep work</span>}
                </div>
              </div>
              <button className="btn" onClick={() => completeTask(next.id)} disabled={busy}>Mark done</button>
            </div>
          </section>
        )}

        <section className="card">
          <div className="label">Tasks <span className="count">{stats.open} open</span></div>
          {tasks.length === 0 ? (
            <div className="empty">
              <div className="orb" />
              Nothing open. Type a task above and it's handled.
            </div>
          ) : (
            tasks.map((t) => (
              <div key={t.id} className="task">
                <button className="check" onClick={() => completeTask(t.id)} aria-label="Complete task">✓</button>
                <div className="task-main">
                  <div className="task-title">{t.title}</div>
                  <div className="badges">
                    <DueBadge due={t.due} />
                    {t.energy === "high" && <span className="badge deep">Deep work</span>}
                  </div>
                </div>
                <button className="btn ghost" onClick={() => act(() => api.proposeFollowup(t.id), "Follow-up drafted")} disabled={busy}>
                  Follow up
                </button>
              </div>
            ))
          )}
        </section>

        <section className="card">
          <div className="label">Break a goal into steps</div>
          <div className="composer">
            <input
              className="field"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && planGoal()}
              placeholder="launch the newsletter"
            />
            <button className="btn" onClick={planGoal} disabled={busy || !goal.trim()}>Plan</button>
          </div>
        </section>

        <section className="card">
          <div className="label">Awaiting your approval <span className="count">{followups.length}</span></div>
          {followups.length === 0 ? (
            <div className="empty" style={{ padding: "18px 0" }}>No drafts waiting. The agent will leave them here for you.</div>
          ) : (
            followups.map((f) => (
              <div key={f.id} className="draft">
                <p>{f.draft}</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn good" onClick={() => act(() => api.approve(f.id), "Approved")} disabled={busy}>Approve</button>
                  <button className="btn ghost" onClick={() => act(() => api.reject(f.id), "Draft rejected")} disabled={busy}>Reject</button>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="card">
          <div className="label">What I've learned</div>
          <div className="stats">
            <div className="stat">
              <div className="stat-n">{stats.done}</div>
              <div className="stat-l">Tasks completed</div>
            </div>
            <div className="stat">
              <div className="stat-n">{insights?.peak_hour ?? "–"}</div>
              <div className="stat-l">{insights?.peak_hour == null ? "Learning your rhythm (needs 5 completions)" : "Your most productive hour"}</div>
            </div>
          </div>
        </section>
      </div>

      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind === "err" ? "err" : ""}`}>{t.msg}</div>
        ))}
      </div>
    </>
  );
}
