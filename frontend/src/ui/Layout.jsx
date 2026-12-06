import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useAuth } from "../auth";
import { api, DEMO, qs } from "../api";
import { useDebounced } from "../hooks";
import Art, { Logo } from "./Art";
import { Icon, ease } from "./kit";
import { LANGUAGES, coverage, useI18n } from "../i18n";

const PUBLIC_LINKS = [["/", "home"], ["/places", "places"], ["/skills", "skills"], ["/tourism", "tourism"], ["/training", "training"], ["/jobs", "jobs"]];

export function LanguagePicker() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const cur = LANGUAGES.find((l) => l[0] === lang) || LANGUAGES[0];
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open]);
  return (
    <>
      <button className="icon-btn lang-btn" onClick={() => setOpen(true)} aria-label={`${t("language")}: ${cur[2]}`}>
        <Icon name="globe" /><span className="lang-code">{cur[0].toUpperCase()}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => setOpen(false)}>
            <motion.div className="langpanel" initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.45, ease }} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Choose language">
              <div className="spread" style={{ marginBottom: ".4rem" }}>
                <div><span className="eyebrow">{t("language")}</span><h3 style={{ marginTop: ".4rem", fontSize: "1.6rem" }}>22 official languages of India</h3></div>
                <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close"><Icon name="x" /></button>
              </div>
              <p className="small muted" style={{ marginBottom: "1rem" }}>The 22 languages of the Eighth Schedule of the Constitution, plus English. Interface translations are drafts awaiting review by native speakers; anything not yet translated shows in English.</p>
              <motion.div className="langgrid" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.018 } } }}>
                {LANGUAGES.map(([code, native, english, font, rtl]) => {
                  const cov = coverage(code);
                  return (
                    <motion.button key={code} className={`langopt ${code === lang ? "on" : ""}`} variants={{ h: { opacity: 0, y: 12 }, s: { opacity: 1, y: 0 } }}
                      onClick={() => { setLang(code); setOpen(false); }} lang={code} dir={rtl ? "rtl" : "ltr"}>
                      <span className="ln" style={font ? { fontFamily: `"${font}", var(--sans)` } : null}>{native}</span>
                      <span className="le" dir="ltr">{english}{code !== "en" && cov < 100 && <em> · {cov === 0 ? "help translate" : `${cov}% translated`}</em>}</span>
                    </motion.button>
                  );
                })}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Nav({ onSearch }) {
  const { user, logout, unread } = useAuth();
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => { const f = () => setScrolled(window.scrollY > 12); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setOpen(false); setMenu(false); }, [loc.pathname]);

  const roleLinks = !user ? [] : user.role === "admin" ? [["/admin", "Admin"]] : [["/dashboard", "Dashboard"]];
  const links = [...PUBLIC_LINKS.map(([to, k]) => [to, t(k)]), ...roleLinks];

  return (
    <>
      <nav className={`nav ${scrolled ? "scrolled" : ""}`}>
        <div className="container nav-inner">
          <Link to="/" className="brand" aria-label="Home">
            <Logo />
            <span>Heritage Skills<small>Mysuru · Salem · Dhanbad</small></span>
          </Link>
          <div className="nav-links">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
                {({ isActive }) => <>{isActive && <motion.span layoutId="navpill" className="nav-pill" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}{label}</>}
              </NavLink>
            ))}
          </div>
          <div className="nav-actions">
            <LanguagePicker />
            <button className="icon-btn" onClick={onSearch} aria-label={`${t("search")} (Ctrl+K)`}><Icon name="search" /></button>
            {user ? (
              <>
                <button className="icon-btn" onClick={() => nav("/notifications")} aria-label="Notifications">
                  <Icon name="bell" />{unread > 0 && <span className="dot" />}
                </button>
                <div style={{ position: "relative" }}>
                  <button className="btn ghost sm hide-m" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
                    <Icon name="user" size={16} /> {user.name.split(" ")[0]}
                  </button>
                  <AnimatePresence>
                    {menu && (
                      <motion.div className="panel" style={{ position: "absolute", right: 0, top: 50, width: 230, padding: ".5rem", boxShadow: "var(--shadow)", zIndex: 60 }}
                        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                        <div className="small muted" style={{ padding: ".5rem .7rem" }}>Signed in as <b style={{ textTransform: "capitalize" }}>{user.role}</b></div>
                        {[["/dashboard", "Dashboard", "grid"], user.role === "admin" && ["/admin", "Admin console", "shield"],
                          user.role === "learner" && ["/applications", "My applications", "file"], ["/profile", "Profile", "user"],
                          ["/notifications", "Notifications", "bell"], ["/settings", "Settings", "settings"]].filter(Boolean).map(([to, l, i]) => (
                          <Link key={to} to={to} className="row" style={{ padding: ".55rem .7rem", borderRadius: 8, gap: ".6rem", fontWeight: 600, fontSize: ".9rem" }}><Icon name={i} size={16} />{l}</Link>
                        ))}
                        <button className="row" style={{ padding: ".55rem .7rem", border: 0, background: "none", gap: ".6rem", fontWeight: 600, fontSize: ".9rem", color: "var(--maroon)", width: "100%" }}
                          onClick={() => { logout(); nav("/"); }}><Icon name="logout" size={16} />Log out</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link className="btn ghost sm hide-m" to="/login">{t("login")}</Link>
                <Link className="btn sm hide-m" to="/register">{t("register")}</Link>
              </>
            )}
            <button className="icon-btn burger" onClick={() => setOpen((o) => !o)} aria-label="Menu"><Icon name={open ? "x" : "menu"} /></button>
          </div>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div className="mobile-menu" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease }}>
            {[...links, ["/apprenticeships", "Apprenticeships"], ["/about", "About"],
              ...(user ? [["/profile", "Profile"], ["/notifications", "Notifications"], ["/settings", "Settings"]] : [["/login", "Login"], ["/register", "Register"]])].map(([to, l], i) => (
              <motion.div key={to} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}><Link to={to}>{l}</Link></motion.div>
            ))}
            {user && <button className="btn ghost block" style={{ marginTop: "1.5rem" }} onClick={() => { logout(); nav("/"); }}>Log out</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div className="progress" style={{ scaleX }} />;
}

/* --------------------------------------------------- command palette ---- */
export function CommandPalette({ open, onClose }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState(null);
  const [idx, setIdx] = useState(0);
  const dq = useDebounced(q, 200);
  const nav = useNavigate();
  const input = useRef(null);
  useEffect(() => { if (open) { setQ(""); setRes(null); setTimeout(() => input.current?.focus(), 50); } }, [open]);
  useEffect(() => {
    if (dq.trim().length < 2) { setRes(null); return; }
    api(`/search${qs({ q: dq })}`).then(setRes).catch(() => setRes(null));
  }, [dq]);
  const groups = res ? [
    ["Places", (res.districts || []).map((r) => ({ t: r.name, sub: r.state, to: `/regions/${r.slug}`, motif: "palace" }))],
    ["District products (ODOP)", (res.products || []).map((p) => ({ t: p.name, sub: `${p.region?.name}, ${p.region?.state} · ${p.category}`, to: `/regions/${p.region?.slug}`, motif: "loom" }))],
    ["Skills", res.skills.map((s) => ({ t: s.name, sub: s.region?.name, to: `/skills/${s.slug}`, motif: s.motif }))],
    ["Destinations", res.destinations.map((d) => ({ t: d.name, sub: d.region?.name, to: `/tourism/${d.slug}`, motif: d.motif }))],
    ["Training", res.trainings.map((t) => ({ t: t.title, sub: t.region?.name, to: `/training/${t.id}`, motif: t.skill?.motif }))],
    ["Jobs", res.jobs.map((j) => ({ t: j.title, sub: j.employer?.name, to: `/jobs/${j.id}`, motif: "generic" }))],
  ].filter(([, i]) => i.length) : [];
  const flat = groups.flatMap(([, i]) => i);
  const go = (to) => { onClose(); nav(to); };
  const key = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(flat.length - 1, i + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    if (e.key === "Enter") { if (flat[idx]) go(flat[idx].to); else if (q.trim()) go(`/skills?q=${encodeURIComponent(q)}`); }
    if (e.key === "Escape") onClose();
  };
  let n = -1;
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div className="cmdk" initial={{ opacity: 0, y: -20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="cmdk-input"><Icon name="search" />
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} onKeyDown={key}
                placeholder="Search crafts, places, products, training, jobs…" aria-label="Search" />
              <span className="kbd">Esc</span>
            </div>
            <div className="cmdk-list">
              {!res && <div className="small muted" style={{ padding: "1rem" }}>Try “Jaipur”, “chikan”, “Kerala”, “Charminar”, “guide”…</div>}
              {res && !flat.length && <div className="small muted" style={{ padding: "1rem" }}>No results for “{q}”.</div>}
              {groups.map(([g, items]) => (
                <div key={g}>
                  <div className="cmdk-group">{g}</div>
                  {items.map((it) => { n++; const me = n; return (
                    <div key={it.to} className={`cmdk-item ${me === idx ? "on" : ""}`} onMouseEnter={() => setIdx(me)} onClick={() => go(it.to)}>
                      <div className="cmdk-thumb"><Art motif={it.motif || "generic"} /></div>
                      <div><div style={{ fontWeight: 700 }}>{it.t}</div><div className="small muted">{it.sub}</div></div>
                    </div>
                  ); })}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------- AI assistant --- */
const SUGGEST = ["Where can I learn silk weaving?", "Crafts in Salem", "What to see in Mysuru?", "How do I apply for training?"];
export function Assistant() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ role: "bot", text: "Namaskara! I can help you find crafts, training, tourism spots and jobs in Mysuru, Salem and Dhanbad. I only answer from the portal's own records." }]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const body = useRef(null);
  useEffect(() => { body.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [msgs, busy]);
  const send = async (text) => {
    const t = (text ?? q).trim(); if (!t || busy) return;
    setQ(""); setMsgs((m) => [...m, { role: "user", text: t }]); setBusy(true);
    try {
      const r = await api("/assistant/chat", { method: "POST", body: { message: t } });
      setMsgs((m) => [...m, { role: "bot", text: r.answer, sources: r.sources, mode: r.mode }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "bot", text: "The assistant is unavailable right now — you can still use search and filters. (" + e.message + ")" }]);
    } finally { setBusy(false); }
  };
  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button className="fab" onClick={() => setOpen(true)} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }}>
            <span className="pulse" /> {t("askGuide")}
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div className="chat" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ duration: 0.45, ease }} style={{ transformOrigin: "bottom right" }}>
            <div className="chat-head">
              <Logo size={34} />
              <div style={{ flex: 1 }}><b style={{ fontFamily: "var(--display)" }}>Heritage Guide</b><div className="small" style={{ opacity: 0.7 }}>Grounded in verified portal data</div></div>
              <button className="icon-btn" style={{ background: "transparent", color: "inherit", borderColor: "rgba(255,255,255,.2)" }} onClick={() => setOpen(false)} aria-label="Close"><Icon name="x" /></button>
            </div>
            <div className="chat-body" ref={body}>
              {msgs.map((m, i) => (
                <motion.div key={i} className={`msg ${m.role}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                  {m.text}
                  {m.sources?.length > 0 && <div className="srcs">{m.sources.slice(0, 6).map((s) => <Link key={s.link} to={s.link} onClick={() => setOpen(false)}>{s.title}</Link>)}</div>}
                  {m.mode === "fallback" && <div className="small muted" style={{ marginTop: ".4rem" }}>Answered from portal records (AI model not configured).</div>}
                </motion.div>
              ))}
              {busy && <div className="msg bot typing"><i /><i /><i /></div>}
              {msgs.length < 2 && <div className="suggest">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>}
            </div>
            <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about crafts, training, jobs…" maxLength={500} aria-label="Message" />
              <button className="btn sm" style={{ width: 44, padding: 0, height: 44 }} disabled={busy} aria-label="Send"><Icon name="send" /></button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand" style={{ color: "var(--ivory)" }}><Logo /><span>Heritage Skills<small style={{ color: "rgba(251,247,239,.5)" }}>Skill · Tourism · Employment</small></span></div>
            <p className="small" style={{ marginTop: "1rem", maxWidth: 340 }}>
              A CSE college project connecting learners, trainers, employers and visitors with the traditional skills, heritage and livelihoods of Mysuru, Salem and Dhanbad.
            </p>
            {DEMO && <p className="small" style={{ marginTop: ".8rem", color: "var(--gold-2)" }}>Preview mode — data is stored only in this browser.</p>}
          </div>
          <div><h4>Explore</h4><Link to="/places">Mysuru · Salem · Dhanbad</Link><Link to="/skills">Traditional skills</Link><Link to="/tourism">Tourism & heritage</Link></div>
          <div><h4>Opportunities</h4><Link to="/training">Training programmes</Link><Link to="/apprenticeships">Apprenticeships</Link><Link to="/jobs">Employment</Link><Link to="/register">Join the portal</Link></div>
          <div><h4>Sources</h4>
            <a href="https://search.ipindia.gov.in/GIRPublicSearch/" target="_blank" rel="noreferrer">GI Registry, Govt. of India ↗</a>
            <a href="https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf" target="_blank" rel="noreferrer">ODOP product list (DPIIT) ↗</a>
            <a href="https://www.incredibleindia.gov.in/" target="_blank" rel="noreferrer">Incredible India ↗</a>
            <a href="https://mysore.nic.in/" target="_blank" rel="noreferrer">Mysuru District ↗</a>
            <a href="https://salem.nic.in/" target="_blank" rel="noreferrer">Salem District ↗</a>
            <a href="https://dhanbad.nic.in/" target="_blank" rel="noreferrer">Dhanbad District ↗</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Heritage Skills Portal · Academic project</span>
          <span><Link to="/about" style={{ display: "inline" }}>About this project</Link></span>
        </div>
      </div>
    </footer>
  );
}
