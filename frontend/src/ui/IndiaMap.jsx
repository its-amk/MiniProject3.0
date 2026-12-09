/* Detailed geographic map of India drawn from pre-projected SVG paths (sharp at 4K).
   Layers: sea with coastline ripples · lat/long grid and Tropic of Cancer · states in
   their theme colours · district boundaries for Karnataka, Tamil Nadu and Jharkhand
   with Mysuru, Salem and Dhanbad highlighted · named rivers · sea labels · compass.
   Pins sit at the places' real coordinates. Zoom with the buttons, drag to pan. */
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import MAP from "./indiaPaths.json";
export { MAP };
import { patternUrl, stateTheme } from "../themes";
import { ease } from "./kit";

const CITY_OF = { karnataka: "mysuru", "tamil-nadu": "salem", jharkhand: "dhanbad" };
const PIN_SIDE = { karnataka: -1, "tamil-nadu": 1, jharkhand: 0 };   // Mysuru label to the left, Salem to the right
const FULL = [0, 0, MAP.w, MAP.h];

function focusBox(slug) {
  const b = MAP.states[slug]?.b;
  if (!b) return FULL;
  const pad = 30, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
  const s = Math.max(w / MAP.w, h / MAP.h);           // keep the map's aspect ratio
  const W = MAP.w * s, H = MAP.h * s;
  return [b[0] - pad - (W - w) / 2, b[1] - pad - (H - h) / 2, W, H];
}

export default function IndiaMap({ states = [], highlight, onPick, compact, children, labels, tip, focus }) {
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const wrap = useRef(null);
  const [hover, setHover] = useState(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [vb, setVb] = useState(() => (focus ? focusBox(focus) : FULL));
  const drag = useRef(null);
  const bySlug = useMemo(() => Object.fromEntries(states.map((s) => [s.slug, s])), [states]);
  const entries = useMemo(() => Object.entries(MAP.states).sort((a, b) => b[1].area - a[1].area), []);
  const zoom = vb[2] / MAP.w;                          // 1 = whole country, smaller = zoomed in
  const k = Math.min(1, zoom * 1.15);                  // keeps strokes and text a sensible size when zoomed

  const move = (e) => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
    if (drag.current && r) {
      const dx = ((e.clientX - drag.current.x) / r.width) * vb[2], dy = ((e.clientY - drag.current.y) / r.height) * vb[3];
      drag.current = { x: e.clientX, y: e.clientY };
      setVb(([x, y, w, h]) => [x - dx, y - dy, w, h]);
    }
  };
  const zoomBy = (f) => setVb(([x, y, w, h]) => {
    const nw = Math.min(MAP.w, Math.max(MAP.w / 8, w * f)), nh = nw * (MAP.h / MAP.w);
    if (nw >= MAP.w) return FULL;
    return [x + (w - nw) / 2, y + (h - nh) / 2, nw, nh];
  });
  const pick = (slug) => { const s = bySlug[slug]; if (!s) return; onPick ? onPick(s) : nav("/"); };
  const active = hover?.slug || highlight;
  const showDistricts = !!(labels || focus);

  return (
    <div className={`gmap ${compact ? "compact" : ""} ${zoom < 0.99 ? "zoomed" : ""}`} ref={wrap} onMouseMove={move}
      onMouseLeave={() => { setHover(null); drag.current = null; }}
      onPointerDown={(e) => { if (zoom < 0.99) drag.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={() => { drag.current = null; }}>
      <svg viewBox={vb.map((n) => n.toFixed(1)).join(" ")} role="img" aria-label="Detailed map of India with states, rivers and the three places" shapeRendering="geometricPrecision">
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
          <radialGradient id="gm-sea" cx="50%" cy="60%" r="70%">
            <stop offset="0" stopColor="#eaf3f2" /><stop offset="1" stopColor="#d3e6e4" />
          </radialGradient>
          <linearGradient id="gm-land" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".14" /><stop offset="1" stopColor="#000" stopOpacity=".1" /></linearGradient>
          <clipPath id="gm-clip"><path d={MAP.outline} /></clipPath>
          <path id="gm-tropic" d={MAP.tropic} />
        </defs>

        {/* sea, grid, coastline ripples */}
        {!compact && <rect x="-200" y="-200" width={MAP.w + 400} height={MAP.h + 400} fill="url(#gm-sea)" rx="24" />}
        <path d={MAP.grat} fill="none" stroke="#7aa6a3" strokeWidth={0.6 * k} strokeDasharray={`${3 * k} ${4 * k}`} opacity=".5" />
        {[22, 14, 7].map((w, i) => <path key={w} d={MAP.outline} fill="none" stroke="#7fb3b0" strokeWidth={w * k} opacity={0.08 + i * 0.07} strokeLinejoin="round" />)}
        <motion.path d={MAP.outline} fill="#f4ead6" stroke="#8a6a3a" strokeWidth={2.4 * k}
          initial={reduce ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 2.2, ease }} />

        {/* states */}
        {entries.map(([slug, g], i) => {
          const s = bySlug[slug];
          const on = active === slug;
          const dim = (active && !on) || (labels && !s);
          return (
            <motion.path key={slug} d={g.d} className={`gmap-state ${on ? "on" : ""}`} fill={`url(#gm-${slug})`} stroke="#fffaf0" strokeWidth={(on ? 2.4 : 0.9) * k}
              initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
              animate={{ opacity: labels && !s ? 0.34 : dim ? 0.6 : 1 }}
              transition={{ duration: 0.45, ease, delay: reduce ? 0 : 0.3 + i * 0.02, opacity: { duration: 0.3 } }}
              style={{ cursor: s ? "pointer" : "default" }}
              onMouseEnter={() => s && setHover(s)} onFocus={() => s && setHover(s)} onBlur={() => setHover(null)}
              onClick={() => !drag.current && pick(slug)} tabIndex={s ? 0 : -1} role="button"
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick(slug)}
              aria-label={s ? `${s.name}, capital ${s.capital}` : slug} />
          );
        })}
        <path d={MAP.outline} fill="url(#gm-land)" pointerEvents="none" />
        <path d={MAP.inner} fill="none" stroke="#fffaf0" strokeWidth={1.1 * k} strokeLinejoin="round" pointerEvents="none" opacity=".9" />

        {/* districts of the three states */}
        {showDistricts && Object.entries(MAP.districts).map(([st, D]) => (
          <g key={st} pointerEvents="none">
            <path d={D.mesh} fill="none" stroke="#fff" strokeWidth={0.55 * k} opacity=".7" strokeDasharray={`${2.5 * k} ${1.5 * k}`} />
            {D.hl && <path d={D.hl.d} className="gmap-district" fill="#e3b04b" fillOpacity=".85" stroke="#7a1f2b" strokeWidth={1.4 * k} />}
            {focus && D.names.map((n) => zoom < 0.5 && <text key={n.n} x={n.c[0]} y={n.c[1]} className="gmap-dname" style={{ fontSize: 5.5 * k / zoom * zoom + 4 }} textAnchor="middle">{n.n}</text>)}
          </g>
        ))}

        {/* rivers */}
        <g clipPath="url(#gm-clip)" pointerEvents="none">
          {MAP.rivers.map((r, i) => (
            <path key={i} id={`gm-r${i}`} d={r.d} fill="none" stroke="#3b8fb5" strokeWidth={(r.r <= 3 ? 2.2 : r.r <= 6 ? 1.6 : 1.1) * k} strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
          ))}
        </g>
        {!compact && MAP.riverLabels.map((r) => (
          <text key={r.n} className="gmap-river" style={{ fontSize: 12 * k }} transform={`translate(${r.x} ${r.y}) rotate(${r.a})`} dy={-4 * k} textAnchor="middle" pointerEvents="none">{r.n}</text>
        ))}

        {/* Tropic of Cancer, seas, compass */}
        <path d={MAP.tropic} fill="none" stroke="#b4532a" strokeWidth={1 * k} strokeDasharray={`${8 * k} ${5 * k}`} opacity=".7" pointerEvents="none" />
        {!compact && <text className="gmap-note" style={{ fontSize: 11 * k }} dy={-4 * k}><textPath href="#gm-tropic" startOffset="24%">Tropic of Cancer · 23.4°N</textPath></text>}
        {!compact && Object.entries(MAP.seas).map(([n, c]) => <text key={n} x={c[0]} y={c[1]} className="gmap-sea" style={{ fontSize: 20 * k }} textAnchor="middle">{n}</text>)}
        {!compact && (
          <g transform="translate(905 960)" className="gmap-compass" pointerEvents="none">
            <circle r="34" fill="#fffaf0" stroke="#8a6a3a" strokeWidth="1.5" opacity=".9" />
            <path d="M0 -30 L7 0 L0 30 L-7 0Z" fill="#7a1f2b" /><path d="M0 -30 L7 0 L-7 0Z" fill="#c9973f" />
            <path d="M-30 0 L0 -5 L30 0 L0 5Z" fill="#8a6a3a" opacity=".6" />
            <text y="-38" textAnchor="middle">N</text>
          </g>
        )}

        {/* small UT markers */}
        {!labels && entries.filter(([, g]) => g.m).map(([slug, g]) => {
          const s = bySlug[slug];
          const on = active === slug;
          return (
            <g key={"m" + slug} className="gmap-marker" transform={`translate(${g.m[0]} ${g.m[1]})`} onClick={() => pick(slug)}
              onMouseEnter={() => s && setHover(s)} style={{ cursor: "pointer" }} role="button" aria-label={s ? s.name : slug}>
              <circle r={(compact ? 9 : 13) * k} className="gm-pulse" fill={stateTheme(slug).primary} opacity=".35" />
              <circle r={(on ? 9 : 6.5) * k} fill={stateTheme(slug).primary} stroke="#fff" strokeWidth={2 * k} />
            </g>
          );
        })}
        {!compact && !labels && entries.filter(([, g]) => g.area > 14000).map(([slug, g]) => {
          const s = bySlug[slug];
          return s ? <text key={"l" + slug} x={g.c[0]} y={g.c[1]} className="gmap-label" textAnchor="middle" pointerEvents="none" opacity={active && active !== slug ? 0.35 : 0.95}>{s.capital}</text> : null;
        })}

        {/* the three places, at their real coordinates */}
        {labels && Object.entries(labels).map(([slug, text]) => {
          const c = MAP.cities[CITY_OF[slug]] || MAP.states[slug]?.c;
          if (!c) return null;
          return (
            <g key={"pin" + slug} transform={`translate(${c[0]} ${c[1]})`} pointerEvents="none">
              <circle r={20 * k} className="gm-pulse" fill="#fff" opacity=".55" />
              <path d={`M0 0 C${-10 * k} ${-14 * k} ${-12 * k} ${-26 * k} 0 ${-30 * k} C${12 * k} ${-26 * k} ${10 * k} ${-14 * k} 0 0Z`} fill="#7a1f2b" stroke="#fff" strokeWidth={2 * k} />
              <circle cy={-19 * k} r={4.5 * k} fill="#fff" />
              <text x={(PIN_SIDE[slug] || 0) * 16 * k} y={(PIN_SIDE[slug] ? -12 : -38) * k} textAnchor={PIN_SIDE[slug] === -1 ? "end" : PIN_SIDE[slug] === 1 ? "start" : "middle"} className="gmap-pin-label" style={{ fontSize: 28 * k }}>{text}</text>
            </g>
          );
        })}
        {focus && CITY_OF[focus] && MAP.cities[CITY_OF[focus]] && (
          <g transform={`translate(${MAP.cities[CITY_OF[focus]].join(" ")})`} pointerEvents="none">
            <circle r={9 * k} className="gm-pulse" fill="#7a1f2b" opacity=".4" /><circle r={4 * k} fill="#7a1f2b" stroke="#fff" strokeWidth={1.5 * k} />
          </g>
        )}
        {children}
      </svg>

      {!compact && (
        <div className="gmap-zoom" onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => zoomBy(0.6)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => zoomBy(1 / 0.6)} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => setVb(FULL)} aria-label="Show all of India" title="Show all of India">⤢</button>
        </div>
      )}
      <AnimatePresence>
        {hover && !drag.current && (
          <motion.div className="imap-tip" style={{ left: pos.x, top: pos.y }} initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.2, ease }}>
            {tip ? tip(hover) : <>
              <b>{hover.name}</b>
              <span>{stateTheme(hover.slug).name} · Capital: {hover.capital}</span>
            </>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
