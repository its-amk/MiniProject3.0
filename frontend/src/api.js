/* Thin API client. In "demo" builds (npm run build:demo) every call is served by an
   in-browser mock backed by a snapshot of the real Flask API, so the UI can be
   previewed without a server. Normal builds talk to Flask at VITE_API_URL. */
const BASE = (import.meta.env.VITE_API_URL || "") + "/api";
export const DEMO = import.meta.env.MODE === "demo";
let mock = null;

export function getToken() {
  try { return localStorage.getItem("hp_token"); } catch { return null; }
}
export function setToken(t) {
  try { t ? localStorage.setItem("hp_token", t) : localStorage.removeItem("hp_token"); } catch { /* storage blocked */ }
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = "GET", body, signal } = {}) {
  if (DEMO) {
    mock = mock || (await import("./demo/mockApi.js"));
    await new Promise((r) => setTimeout(r, 120 + Math.random() * 160));
    return mock.handle(method, path, body, getToken());
  }
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Cannot reach the server. Is the Flask API running on port 5000?", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data;
}

export const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
