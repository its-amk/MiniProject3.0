import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValue, useSpring, animate } from "framer-motion";
import { Link } from "react-router-dom";

export const ease = [0.22, 1, 0.36, 1];

/* ------------------------------------------------------------------ icons */
const P = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 18l-6-6 6-6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2",
  user: "M20 21a8 8 0 1 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9Zm4.3 13a2 2 0 0 0 3.4 0",
  heart: "M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z",
  check: "M5 12.5 10 17l9-10",
  x: "M6 6l12 12M18 6 6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z",
  briefcase: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm0 14a2 2 0 0 1 2-2h13",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  seat: "M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5M5 11h14v5H5zM7 16v4m10-4v4",
  rupee: "M7 4h10M7 9h10M7 4c5 0 7 1.5 7 5s-3 5-7 5l7 6",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  send: "M4 12 20 4l-6 16-3-7-7-1Z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  file: "M6 3h8l4 4v14H6zM14 3v4h4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-2-1.2L14.5 3h-5l-.4 2.5a7.5 7.5 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-.9c.6.5 1.3.9 2 1.2l.4 2.5h5l.4-2.5c.7-.3 1.4-.7 2-1.2l2.4.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  plus: "M12 5v14M5 12h14",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5v-5m0-3h.01",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  edit: "M4 20h4L19 9l-4-4L4 16v4Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18",
};
export function Icon({ name, size = 18, stroke = 1.8, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}

/* ------------------------------------------------------------ reveal etc */
export function Reveal({ children, delay = 0, y = 26, as = "div", className, style }) {
  const M = motion[as] || motion.div;
  return (
    <M className={className} style={style} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.85, ease, delay }}>
      {children}
    </M>
  );
}

export function Stagger({ children, className, gap = 0.07 }) {
  return (
    <motion.div className={className} initial="h" whileInView="s" viewport={{ once: true, margin: "-40px" }}
      variants={{ s: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}
export const item = { h: { opacity: 0, y: 28 }, s: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } };

export function Counter({ to = 0, suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

/* Card that tilts slightly and has a cursor spotlight */
export function TiltCard({ to, children, className = "", onClick }) {
  const ref = useRef(null);
  const rx = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 });
  const move = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${px * 100}%`); el.style.setProperty("--my", `${py * 100}%`);
    if (window.matchMedia("(hover: hover)").matches) { ry.set((px - 0.5) * 5); rx.set(-(py - 0.5) * 5); }
  };
  const leave = () => { rx.set(0); ry.set(0); };
  const inner = (
    <motion.div ref={ref} className={`card hover ${className}`} onMouseMove={move} onMouseLeave={leave} onClick={onClick}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }} variants={item}>
      <div className="spot" />
      {children}
    </motion.div>
  );
  return to ? <Link to={to} style={{ display: "block", height: "100%" }}>{inner}</Link> : inner;
}

/* ------------------------------------------------------------- badges --- */
const VLABEL = { verified: "Verified", pending: "Pending verification", demo: "Sample data", inactive: "Inactive" };
export function VBadge({ status, short }) {
  if (!status) return null;
  return <span className={`badge ${status}`} title={VLABEL[status]}><i />{short && status === "pending" ? "Pending" : VLABEL[status]}</span>;
}
export function StatusBadge({ status, label }) {
  return <span className={`badge status-${status}`}><i />{label || status.replace("_", " ")}</span>;
}

export function DemoNotice({ what = "This listing" }) {
  return (
    <div className="demo-ribbon"><Icon name="info" /> {what} is demonstration (sample) data used to show how the portal works — not a real person, organisation or vacancy.</div>
  );
}

export function SourceBox({ v }) {
  if (!v) return null;
  return (
    <div className="source-box">
      <div className="row" style={{ marginBottom: ".4rem" }}><VBadge status={v.status} /></div>
      {v.source_name ? (
        <div>Source: {v.source_url ? <a href={v.source_url} target="_blank" rel="noreferrer">{v.source_name} ↗</a> : v.source_name}</div>
      ) : v.status !== "demo" && <div>Source: not yet recorded — information is being collected and will be updated after local verification.</div>}
      {v.last_verified && <div>Last verified: {new Date(v.last_verified).toLocaleDateString("en-IN", { dateStyle: "medium" })}</div>}
      {v.last_updated && <div>Last updated: {new Date(v.last_updated).toLocaleDateString("en-IN", { dateStyle: "medium" })}</div>}
    </div>
  );
}

/* ----------------------------------------------------------- skeletons --- */
export const SkeletonGrid = ({ n = 6, h = 320, cls = "g3" }) => (
  <div className={`grid ${cls}`}>{Array.from({ length: n }).map((_, i) => <div key={i} className="skeleton" style={{ height: h }} />)}</div>
);

export function Empty({ title = "Nothing here yet", text, action }) {
  return (
    <motion.div className="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h3>{title}</h3>
      <p>{text || "Information is being collected and will be updated after local verification."}</p>
      {action && <div style={{ marginTop: "1.2rem" }}>{action}</div>}
    </motion.div>
  );
}

export function ErrorBox({ error, retry }) {
  return (
    <div className="empty">
      <h3>Couldn't load this</h3>
      <p>{error}</p>
      {retry && <button className="btn ghost sm" style={{ marginTop: "1rem" }} onClick={retry}>Try again</button>}
    </div>
  );
}

export function PageHead({ eyebrow, title, text, children }) {
  return (
    <header className="page-head container">
      <Reveal><span className="eyebrow">{eyebrow}</span></Reveal>
      <Reveal delay={0.05}><h1 style={{ marginTop: ".8rem" }}>{title}</h1></Reveal>
      {text && <Reveal delay={0.1}><p>{text}</p></Reveal>}
      {children}
    </header>
  );
}

export function Chips({ options, value, onChange, layoutId }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.value} className={`chip ${value === o.value ? "on" : ""}`} onClick={() => onChange(o.value)}>
          {value === o.value && <motion.span layoutId={layoutId} className="chip-bg" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, id = "tabs" }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.value} className={value === t.value ? "on" : ""} onClick={() => onChange(t.value)}>
          {t.label}{value === t.value && <motion.span layoutId={id} className="tab-line" />}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- modal --- */
export function Modal({ open, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div className="modal" style={wide ? { width: "min(820px,100%)" } : null} role="dialog" aria-modal="true"
            initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.45, ease }} onMouseDown={(e) => e.stopPropagation()}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------------- toasts --- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, set] = useState([]);
  const push = useCallback((text, type = "ok") => {
    const id = Math.random();
    set((x) => [...x, { id, text, type }]);
    setTimeout(() => set((x) => x.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} className={`toast ${t.type}`} layout initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} transition={{ duration: 0.4, ease }}>
              <Icon name={t.type === "error" ? "info" : "check"} /> {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function Field({ label, hint, children, className }) {
  return <div className={`field ${className || ""}`}><label>{label}</label>{children}{hint && <span className="hint">{hint}</span>}</div>;
}

export const initials = (n = "") => n.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
