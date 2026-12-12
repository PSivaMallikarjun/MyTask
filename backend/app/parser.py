import re
from datetime import date, timedelta

WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def _next_weekday(today, target):
    days = (target - today.weekday()) % 7 or 7
    return today + timedelta(days=days)


def parse_task(text, today=None):
    today = today or date.today()
    raw = text.strip()
    lowered = raw.lower()
    due = None
    if "today" in lowered:
        due = today
    elif "tomorrow" in lowered:
        due = today + timedelta(days=1)
    else:
        for i, name in enumerate(WEEKDAYS):
            if name in lowered:
                due = _next_weekday(today, i)
                break
    title = re.sub(r"^(remind me to|remember to|please)\s+", "", raw, flags=re.I)
    title = re.sub(r"\b(today|tomorrow|on\s+\w+day|by\s+\w+day)\b", "", title, flags=re.I)
    title = re.sub(r"\s{2,}", " ", title).strip(" ,.")
    if title:
        title = title[0].upper() + title[1:]
    if re.search(r"\b(plan|write|prepare|review|design|decide)\b", lowered):
        energy = "high"
    elif re.search(r"\b(call|email|reply|pay|send)\b", lowered):
        energy = "low"
    else:
        energy = "medium"
    return {"title": title or raw, "due": due.isoformat() if due else None, "energy": energy}


def split_goal(goal):
    return [
        f"Define what done looks like for: {goal}",
        f"List the first three actions for: {goal}",
        "Do the first action and note what you learned",
        "Review progress and adjust the next step",
    ]


def draft_followup(task_title):
    return f"Hi, just following up on: {task_title}. Would a quick update work for you?"
