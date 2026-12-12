<img width="1342" height="887" alt="Screenshot 2026-12-12 162350" src="https://github.com/user-attachments/assets/fd8f9b57-3124-4fa0-a354-fceda30f0d20" />
<img width="1158" height="926" alt="Screenshot 2026-12-12 162345" src="https://github.com/user-attachments/assets/5b78d25a-a41b-4649-93be-cf1d90bf11cf" />

# MyTask

A personal task agent. Type tasks in plain language, let the agent review your list, and approve any follow-ups it drafts. Nothing is sent without your approval.

## Features

- **Natural-language capture.** "remind me to call the supplier Friday" creates a task due on the next Friday, tagged as a quick task. Keywords like "today" and "tomorrow" work too.
- **Smart next step.** The "Next up" card picks the most urgent task. Overdue items rank first, and deep-work tasks get a boost during your most productive hour.
- **Agent workflow.** "Run agent" reads your open tasks, flags overdue ones, drafts follow-ups for them, and suggests what to do next. Each step appears as it runs.
- **Human-in-the-loop.** Drafts wait under "Awaiting your approval." Approve or reject each one. Approving records the decision; connect an email or SMS sender to actually deliver it.
- **Goal breakdown.** Enter a goal and MyTask creates a starter set of steps.
- **Learns your rhythm.** After five completed tasks, MyTask shows the hour you finish the most tasks.

## Tech stack

- **Backend:** Python, FastAPI, SQLite (standard library, no ORM)
- **Frontend:** React 18, Vite, plain CSS

## Project layout

```
MyTask/
├── backend/
│   ├── app/
│   │   ├── main.py        # API routes
│   │   ├── parser.py      # Task parsing, goal breakdown, follow-up drafts
│   │   ├── priority.py    # Task ranking
│   │   └── store.py       # SQLite storage
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx        # UI and agent workflow
    │   ├── api.js         # Backend client
    │   ├── main.jsx
    │   └── styles.css
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Getting started

You need Python 3.10+ and Node.js 18+.

### 1. Start the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Wait for `Application startup complete`. Interactive API docs are at http://127.0.0.1:8000/docs.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend proxies `/api` requests to the backend on port 8000, so both servers must be running.

## API

| Method | Path | Purpose |
|---|---|---|
| POST | `/tasks/capture` | Create a task from text |
| GET | `/tasks` | Open tasks, ranked, with the next task |
| POST | `/tasks/{id}/done` | Mark a task complete |
| POST | `/tasks/{id}/followup` | Draft a follow-up for a task |
| POST | `/goals` | Create a goal and its steps |
| GET | `/followups` | Drafts awaiting approval |
| POST | `/followups/{id}/approve` | Approve a draft |
| POST | `/followups/{id}/reject` | Reject a draft |
| GET | `/insights` | Completion count and peak hour |

## Data

Tasks are stored in `backend/mytask.db`, created automatically on first run. Delete that file to reset the app.

## Roadmap

- Connect an email or SMS sender for approved follow-ups
- Replace the rule-based parser and goal breakdown with an LLM
- Authentication for multi-user use
- Calendar sync

## License

Private project. All rights reserved.
