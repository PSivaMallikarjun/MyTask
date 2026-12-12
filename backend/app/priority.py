from datetime import date, datetime


def score(task, today, preferred_hour):
    s = 0.0
    if task.get("due"):
        days_left = (date.fromisoformat(task["due"]) - today).days
        s += (100 + abs(days_left)) if days_left < 0 else max(0, 50 - days_left * 5)
    if task.get("energy") == "high" and preferred_hour is not None:
        if abs(datetime.now().hour - preferred_hour) <= 2:
            s += 15
    if task.get("energy") == "low":
        s += 5
    if task.get("reminder_ignored"):
        s -= 10
    return s
