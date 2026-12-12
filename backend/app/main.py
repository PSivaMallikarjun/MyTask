from datetime import date, datetime
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from . import store
from .parser import parse_task, split_goal, draft_followup
from .priority import score

app = FastAPI(title="MyTask Agent")


@app.on_event("startup")
def startup():
    store.init_db()


class CaptureIn(BaseModel):
    text: str


class GoalIn(BaseModel):
    goal: str
    steps: Optional[List[str]] = None


def _peak_hour():
    _, rows = store.execute("SELECT completed_at FROM tasks WHERE completed_at IS NOT NULL")
    if len(rows) < 5:
        return None
    hours = [datetime.fromisoformat(r["completed_at"]).hour for r in rows]
    return max(set(hours), key=hours.count)


@app.post("/tasks/capture")
def capture(body: CaptureIn):
    parsed = parse_task(body.text)
    task_id, _ = store.execute(
        "INSERT INTO tasks (title, due, energy, created_at) VALUES (?,?,?,?)",
        (parsed["title"], parsed["due"], parsed["energy"], store.now()),
    )
    return {"id": task_id, **parsed, "status": "open"}


@app.get("/tasks")
def list_tasks():
    _, rows = store.execute("SELECT * FROM tasks WHERE status='open'")
    today, peak = date.today(), _peak_hour()
    for r in rows:
        r["score"] = score(r, today, peak)
    rows.sort(key=lambda r: r["score"], reverse=True)
    return {"tasks": rows, "next": rows[0] if rows else None}


@app.post("/tasks/{task_id}/done")
def done(task_id: int):
    store.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (store.now(), task_id))
    return {"ok": True}


@app.post("/goals")
def create_goal(body: GoalIn):
    goal_id, _ = store.execute("INSERT INTO goals (title, created_at) VALUES (?,?)", (body.goal, store.now()))
    for step in body.steps or split_goal(body.goal):
        store.execute(
            "INSERT INTO tasks (title, goal_id, energy, created_at) VALUES (?,?,?,?)",
            (step, goal_id, "medium", store.now()),
        )
    return {"goal_id": goal_id}


@app.get("/followups")
def followups():
    _, rows = store.execute("SELECT * FROM followups WHERE status='pending'")
    return {"followups": rows}


@app.post("/tasks/{task_id}/followup")
def propose_followup(task_id: int):
    _, rows = store.execute("SELECT title FROM tasks WHERE id=?", (task_id,))
    if not rows:
        raise HTTPException(404, "Task not found")
    fid, _ = store.execute(
        "INSERT INTO followups (task_id, draft, created_at) VALUES (?,?,?)",
        (task_id, draft_followup(rows[0]["title"]), store.now()),
    )
    return {"id": fid, "status": "pending_approval"}


@app.post("/followups/{fid}/approve")
def approve(fid: int):
    # Nothing is sent here. Connect an email/SMS sender at this point.
    store.execute("UPDATE followups SET status='approved' WHERE id=?", (fid,))
    return {"ok": True}


@app.post("/followups/{fid}/reject")
def reject(fid: int):
    store.execute("UPDATE followups SET status='rejected' WHERE id=?", (fid,))
    return {"ok": True}


@app.get("/insights")
def insights():
    _, done_rows = store.execute("SELECT completed_at FROM tasks WHERE completed_at IS NOT NULL")
    return {"completed_count": len(done_rows), "peak_hour": _peak_hour()}
