import sqlite3
import threading
from datetime import datetime

DB_PATH = "mytask.db"
_lock = threading.Lock()


def _conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with _lock, _conn() as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            due TEXT,
            goal_id INTEGER,
            energy TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'open',
            created_at TEXT,
            completed_at TEXT,
            reminder_ignored INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS followups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER,
            draft TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TEXT
        );
        """)


def execute(sql, params=()):
    with _lock, _conn() as c:
        cur = c.execute(sql, params)
        rows = [dict(r) for r in cur.fetchall()] if cur.description else []
        return cur.lastrowid, rows


def now():
    return datetime.utcnow().isoformat(timespec="seconds")
