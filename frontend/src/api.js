const post = (url, body) =>
  fetch(`/api${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json());
const get = (url) => fetch(`/api${url}`).then((r) => r.json());

export const api = {
  tasks: () => get("/tasks"),
  capture: (text) => post("/tasks/capture", { text }),
  done: (id) => post(`/tasks/${id}/done`),
  goal: (goal) => post("/goals", { goal }),
  followups: () => get("/followups"),
  proposeFollowup: (id) => post(`/tasks/${id}/followup`),
  approve: (id) => post(`/followups/${id}/approve`),
  reject: (id) => post(`/followups/${id}/reject`),
  insights: () => get("/insights"),
};
