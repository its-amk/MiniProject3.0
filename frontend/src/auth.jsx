import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(new Set());
  const [unread, setUnread] = useState(0);

  const refreshMeta = useCallback(async () => {
    try {
      const [s, n] = await Promise.all([api("/me/saved"), api("/me/notifications")]);
      setSaved(new Set(s.keys)); setUnread(n.unread);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!getToken()) { setReady(true); return; }
    api("/auth/me").then((d) => { setUser(d.user); refreshMeta(); })
      .catch(() => setToken(null)).finally(() => setReady(true));
  }, [refreshMeta]);

  const accept = (d) => { setToken(d.token); setUser(d.user); refreshMeta(); return d.user; };
  const login = async (email, password) => accept(await api("/auth/login", { method: "POST", body: { email, password } }));
  const register = async (payload) => accept(await api("/auth/register", { method: "POST", body: payload }));
  const logout = () => { setToken(null); setUser(null); setSaved(new Set()); setUnread(0); };
  const refresh = async () => { const d = await api("/auth/me"); setUser(d.user); return d.user; };

  const toggleSave = async (type, id) => {
    const r = await api("/me/saved", { method: "POST", body: { type, id } });
    setSaved((s) => { const n = new Set(s); const k = `${type}:${id}`; r.saved ? n.add(k) : n.delete(k); return n; });
    return r.saved;
  };

  return (
    <AuthCtx.Provider value={{ user, ready, login, register, logout, refresh, saved, toggleSave, unread, setUnread, refreshMeta }}>
      {children}
    </AuthCtx.Provider>
  );
}
