import { useEffect, useState, useCallback, useRef } from "react";
import { api } from "./api";

/* Fetch with loading/error state; refetches when `path` changes. */
export function useApi(path, deps = []) {
  const [state, set] = useState({ data: null, loading: !!path, error: null });
  const tick = useRef(0);
  const load = useCallback(() => {
    if (!path) return;
    const my = ++tick.current;
    const ctrl = new AbortController();
    set((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: ctrl.signal })
      .then((data) => my === tick.current && set({ data, loading: false, error: null }))
      .catch((e) => e.name !== "AbortError" && my === tick.current && set({ data: null, loading: false, error: e.message }));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(() => load(), [load]);
  return { ...state, reload: load };
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export const money = (n) => (n === null || n === undefined ? "Not provided" : n === 0 ? "Free" : `₹${Number(n).toLocaleString("en-IN")}`);
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const daysLeft = (d) => (d ? Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 86400000) : null);
export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d + (d.endsWith("Z") ? "" : "Z"))) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
