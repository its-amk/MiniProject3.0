/* Geographic map of India (states & UTs) drawn from pre-projected SVG paths.
   Outlines draw themselves in, each state is filled with its own theme colour,
   hovered states lift with a glow, and tiny UTs get pulsing markers. */
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import MAP from "./indiaPaths.json";
export { MAP };
import { patternUrl, stateTheme } from "../themes";
import { ease } from "./kit";

export default function IndiaMap({ states = [], highlight, onPick, compact, children, labels, tip }) {
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const wrap = useRef(null);
  const [hover, setHover] = useState(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const bySlug = useMemo(() => Object.fromEntries(states.map((s) => [s.slug, s])), [states]);
  const entries = useMemo(() => Object.entries(MAP.states).sort((a, b) => b[1].area - a[1].area), []);
  const move = (e) => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const pick = (slug) => { const s = bySlug[slug]; if (!s) return; onPick ? onPick(s) : nav("/"); };
  const active = hover?.slug || highlight;
  return (
    <div className={`gmap ${compact ? "compact" : ""}`} ref={wrap} onMouseMove={move} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} role="img" aria-label="Map of India showing states and union territories">
        <defs>
          {entries.map(([slug]) => {
            const t = stateTheme(slug);
            return (
              <pattern key={slug} id={`gm-${slug}`} width="40" height="40" patternUnits="userSpaceOnUse">
                <rect width="40" height="40" fill={t.primary} />
                <image href={patternUrl(t.pattern, "rgba(255,255,255,.22)", "rgba(255,255,255,.12)").slice(5, -2)} width="40" height="40" />
              </pattern>
            );
          })}
          <filter id="gm-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#2a1208" floodOpacity=".45" />
          </filter>
          <radialGradient id="gm-sea" cx="50%" cy="55%" r="60%">
            <stop offset="0" stopColor="#fff9ec" /><stop offset="1" stopColor="#f1e6cf" />
          </radialGradient>
        </defs>
        {!compact && <rect width={MAP.w} height={MAP.h} fill="url(#gm-sea)" opacity=".0" />}
        <motion.path d={MAP.outline} fill="none" stroke="#b88a3b" strokeWidth={compact ? 2 : 3} opacity=".55"
          initial={reduce ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 2.2, ease }} />
        {entries.map(([slug, g], i) => {
          const s = bySlug[slug];
          const on = active === slug;
          const dim = (active && !on) || (labels && !s);
          return (
            <motion.path key={slug} d={g.d} className={`gmap-state ${on ? "on" : ""}`} fill={`url(#gm-${slug})`} stroke="#fffaf0" strokeWidth={on ? 2.6 : 1.2}
              initial={reduce ? false : { opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
              animate={{ opacity: labels && !s ? 0.28 : dim ? 0.55 : 1, y: on ? -8 : 0 }}
              transition={{ duration: 0.45, ease, delay: reduce ? 0 : 0.3 + i * 0.025, opacity: { duration: 0.3 } }}
              style={{ transformOrigin: `${g.c[0]}px ${g.c[1]}px`, cursor: s ? "pointer" : "default" }}
              onMouseEnter={() => s && setHover(s)} onFocus={() => s && setHover(s)} onBlur={() => setHover(null)}
              onClick={() => pick(slug)} tabIndex={s ? 0 : -1} role="button"
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick(slug)}
              aria-label={s ? `${s.name}, capital ${s.capital}` : slug} />
          );
        })}
        {entries.filter(([, g]) => g.m).map(([slug, g]) => {
          const s = bySlug[slug];
          const on = active === slug;
          return (
            <g key={"m" + slug} className="gmap-marker" transform={`translate(${g.m[0]} ${g.m[1]})`} onClick={() => pick(slug)}
              onMouseEnter={() => s && setHover(s)} style={{ cursor: "pointer" }} role="button" aria-label={s ? s.name : slug}>
              <circle r={compact ? 9 : 13} className="gm-pulse" fill={stateTheme(slug).primary} opacity=".35" />
              <circle r={on ? (compact ? 7 : 9) : (compact ? 5 : 6.5)} fill={stateTheme(slug).primary} stroke="#fff" strokeWidth="2" />
            </g>
          );
        })}
        {!compact && !labels && entries.filter(([, g]) => g.area > 14000).map(([slug, g]) => {
          const s = bySlug[slug];
          return s ? (
            <text key={"l" + slug} x={g.c[0]} y={g.c[1]} className="gmap-label" textAnchor="middle" pointerEvents="none"
              opacity={active && active !== slug ? 0.35 : 0.95}>{s.capital}</text>
          ) : null;
        })}
        {labels && Object.entries(labels).map(([slug, text]) => {
          const g = MAP.states[slug];
          if (!g) return null;
          return (
            <g key={"pin" + slug} transform={`translate(${g.c[0]} ${g.c[1]})`} pointerEvents="none">
              <circle r="20" className="gm-pulse" fill="#fff" opacity=".5" />
              <circle r="9" fill="#7a1f2b" stroke="#fff" strokeWidth="3" />
              <text y="-20" textAnchor="middle" className="gmap-pin-label">{text}</text>
            </g>
          );
        })}
        {children}
      </svg>
      <AnimatePresence>
        {hover && (
          <motion.div className="imap-tip" style={{ left: pos.x, top: pos.y }} initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.2, ease }}>
            {tip ? tip(hover) : <>
              <b>{hover.name}</b>
              <span>{stateTheme(hover.slug).name} · Capital: {hover.capital}</span>
              <span>{hover.counts?.districts ?? "—"} districts · {hover.counts?.destinations ?? 0} places · {hover.counts?.skills ?? 0} crafts</span>
            </>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
