const req = (method, url, body) =>
  fetch(`/api${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (r) => {
    if (!r.ok) throw new Error(`Request failed (${r.status})`);
    return r.json();
  });

export const api = {
  tasks: () => req("GET", "/tasks"),
  capture: (text) => req("POST", "/tasks/capture", { text }),
  done: (id) => req("POST", `/tasks/${id}/done`),
  goal: (goal) => req("POST", "/goals", { goal }),
  followups: () => req("GET", "/followups"),
  proposeFollowup: (id) => req("POST", `/tasks/${id}/followup`),
  approve: (id) => req("POST", `/followups/${id}/approve`),
  reject: (id) => req("POST", `/followups/${id}/reject`),
  insights: () => req("GET", "/insights"),
};
