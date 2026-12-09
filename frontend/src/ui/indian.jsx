/* Indian decorative layer: Bharatanatyam dancers, marigold toran, rotating mandala,
   floating marigold petals, regional greetings and kolam dividers.
   All original vector art. Animations use transforms only (cheap to draw), pause
   when off-screen and switch off for visitors who prefer reduced motion. */
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/* Pause CSS animations inside `ref` while it is off-screen. */
function useOnScreen(ref) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "100px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/* ------------------------------------------------------------ dancer ---- */
/* A jointed Bharatanatyam dancer. Every limb is its own group that rotates about
   its real joint (hip, knee, ankle, shoulder, elbow, wrist, neck), so the CSS can
   play actual adavu steps: tatta adavu (foot stamps in araimandi) and natta adavu
   (one leg stretched sideways on the heel, arms following, torso and gaze turning). */

/* Tapered limb between two joints, with rounded ends. */
function limb(x1, y1, x2, y2, w1, w2) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), f = (n) => n.toFixed(1);
  const c = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  const r1 = w1 / 2, r2 = w2 / 2;
  return `M${f(x1 + nx * r1)} ${f(y1 + ny * r1)}L${f(x2 + nx * r2)} ${f(y2 + ny * r2)}L${f(x2 - nx * r2)} ${f(y2 - ny * r2)}L${f(x1 - nx * r1)} ${f(y1 - ny * r1)}Z${c(x1, y1, r1)}${c(x2, y2, r2)}`;
}

const J = {   // joints in the rest pose (araimandi, arms out)
  hipL: [97, 158], kneeL: [64, 196], ankleL: [66, 250], toeL: [44, 258],
  hipR: [123, 158], kneeR: [156, 196], ankleR: [154, 250], toeR: [176, 258],
  shL: [93, 92], elL: [62, 95], wrL: [33, 90], shR: [127, 92], elR: [158, 95], wrR: [187, 90],
  neck: [110, 80],
};

function Leg({ side, g }) {
  const L = side === "L";
  const [hx, hy] = L ? J.hipL : J.hipR, [kx, ky] = L ? J.kneeL : J.kneeR, [ax, ay] = L ? J.ankleL : J.ankleR, [tx, ty] = L ? J.toeL : J.toeR;
  return (
    <g className={`leg leg-${side}`}>
      <path d={limb(hx, hy, kx, ky, 26, 18)} fill={`url(#${g}silk)`} />
      <g className={`shin shin-${side}`}>
        <path d={limb(kx, ky, ax, ay, 17, 11)} fill={`url(#${g}silk)`} />
        <path d={limb(kx, ky + 34, ax, ay, 13, 10)} fill={`url(#${g}skin)`} />
        <path d={`M${kx - 9} ${ky + 32} L${kx + 9} ${ky + 32}`} stroke={`url(#${g}gold)`} strokeWidth="3" />
        <g className={`foot foot-${side}`}>
          <path d={limb(ax, ay, tx, ty, 10, 7)} fill={`url(#${g}skin)`} />
          <path d={limb(tx + (L ? 4 : -4), ty - 1, tx, ty, 7, 7)} fill="#b3122e" opacity=".85" />
          {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={ax + (i - 2) * 3.2} cy={ay - 5 + (i % 2) * 2} r="2.3" fill={`url(#${g}gold)`} />)}
        </g>
      </g>
    </g>
  );
}

function Arm({ side, g }) {
  const L = side === "L", d = L ? -1 : 1;
  const [sx, sy] = L ? J.shL : J.shR, [ex, ey] = L ? J.elL : J.elR, [wx, wy] = L ? J.wrL : J.wrR;
  return (
    <g className={`arm arm-${side}`}>
      <path d={limb(sx, sy, ex, ey, 12, 9)} fill={`url(#${g}skin)`} />
      <path d={limb(sx, sy, sx + d * 10, sy + 1, 14, 12)} fill={`url(#${g}silk)`} />
      <circle cx={sx + d * 18} cy={sy + 1} r="2.6" fill={`url(#${g}gold)`} />
      <g className={`fore fore-${side}`}>
        <path d={limb(ex, ey, wx, wy, 9, 7)} fill={`url(#${g}skin)`} />
        <path d={`M${wx - d * 5} ${wy - 4} l0 9 M${wx - d * 8} ${wy - 4} l0 9`} stroke={`url(#${g}gold)`} strokeWidth="2.2" />
        <g className={`hand hand-${side}`}>
          {/* pataka: flat palm, fingers together, thumb folded; alta on fingertips */}
          <path d={`M${wx} ${wy - 4} Q${wx + d * 16} ${wy - 9} ${wx + d * 22} ${wy - 15} Q${wx + d * 25} ${wy - 12} ${wx + d * 20} ${wy - 6} Q${wx + d * 12} ${wy + 3} ${wx} ${wy + 4} Z`} fill={`url(#${g}skin)`} />
          <path d={`M${wx + d * 19} ${wy - 13} Q${wx + d * 23} ${wy - 15} ${wx + d * 22} ${wy - 11}`} stroke="#b3122e" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d={`M${wx + d * 4} ${wy - 2} q${d * 5} -6 ${d * 10} -4`} stroke="#6b3014" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

export function Dancer({ delay = 0, silk = "#8f1d2c", silk2 = "#5c0f1a", className = "" }) {
  const g = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 220 300" className={`dancer ${className}`} style={{ "--dly": `${delay}s` }} aria-hidden="true">
      <defs>
        <linearGradient id={`${g}skin`} x1="0" x2="1"><stop offset="0" stopColor="#8a4a2a" /><stop offset=".55" stopColor="#a8643b" /><stop offset="1" stopColor="#7a3d20" /></linearGradient>
        <linearGradient id={`${g}silk`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={silk} /><stop offset="1" stopColor={silk2} /></linearGradient>
        <linearGradient id={`${g}gold`} x1="0" x2="1"><stop offset="0" stopColor="#f6d77c" /><stop offset=".5" stopColor="#d9a23a" /><stop offset="1" stopColor="#a8741c" /></linearGradient>
        <radialGradient id={`${g}face`} cx=".45" cy=".4" r=".7"><stop offset="0" stopColor="#b8744a" /><stop offset="1" stopColor="#87472a" /></radialGradient>
      </defs>
      <ellipse className="d-shadow" cx="110" cy="262" rx="78" ry="7" fill="#000" opacity=".18" />
      <g className="d-root">
        <Leg side="L" g={g} />
        <Leg side="R" g={g} />
        <g className="d-torso">
          {/* fan pleats (the "visiri") hang from the waist between the knees */}
          <g className="d-fan">
            <path d="M110 150 L82 226 Q110 236 138 226 Z" fill={`url(#${g}silk)`} />
            {[-20, -10, 0, 10, 20].map((x, i) => <path key={i} d={`M110 152 L${110 + x * 1.3} 229`} stroke="#000" strokeOpacity=".18" strokeWidth="2" />)}
            <path d="M82 226 Q110 236 138 226" stroke={`url(#${g}gold)`} strokeWidth="5" fill="none" />
          </g>
          {/* hips and waist */}
          <path d="M92 132 Q110 128 128 132 L132 160 Q110 166 88 160 Z" fill={`url(#${g}silk)`} />
          <path d="M96 128 Q110 124 124 128 L123 134 Q110 131 97 134 Z" fill={`url(#${g}skin)`} />
          <path d="M92 136 Q110 132 128 136" stroke={`url(#${g}gold)`} strokeWidth="5" fill="none" />
          <circle cx="110" cy="136" r="4.5" fill={`url(#${g}gold)`} />
          {/* blouse and chest */}
          <path d="M94 90 Q110 84 126 90 Q128 110 124 128 Q110 124 96 128 Q92 110 94 90 Z" fill={`url(#${g}silk)`} />
          {/* pallu draped from left shoulder to right hip */}
          <path d="M96 88 L128 126 L120 130 L92 96 Z" fill={silk2} opacity=".9" />
          <path d="M96 88 L128 126" stroke={`url(#${g}gold)`} strokeWidth="2.4" />
          {/* temple jewellery: two necklaces */}
          <path d="M101 86 Q110 98 119 86" stroke={`url(#${g}gold)`} strokeWidth="2.4" fill="none" />
          <path d="M98 86 Q110 112 122 86" stroke={`url(#${g}gold)`} strokeWidth="2" fill="none" />
          <circle cx="110" cy="105" r="3.2" fill="#b3122e" stroke={`url(#${g}gold)`} strokeWidth="1.5" />
          <Arm side="L" g={g} />
          <Arm side="R" g={g} />
          <g className="d-head">
            <path d={limb(110, 88, 110, 74, 11, 10)} fill={`url(#${g}skin)`} />
            <ellipse cx="110" cy="60" rx="12.5" ry="15" fill={`url(#${g}face)`} />
            {/* hair: centre parting, side hair, bun with jasmine */}
            <path d="M97 58 Q96 42 110 42 Q124 42 123 58 Q121 48 110 47 Q99 48 97 58 Z" fill="#160a06" />
            <circle cx="110" cy="40" r="8" fill="#160a06" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={110 + 9.5 * Math.cos(Math.PI * (1.05 + i * 0.15))} cy={40 + 9.5 * Math.sin(Math.PI * (1.05 + i * 0.15))} r="2" fill="#fffdf4" />)}
            {/* nethi chutti along the parting, earrings, bindi, eyes, lips */}
            <path d="M110 44 L110 51" stroke={`url(#${g}gold)`} strokeWidth="1.6" /><circle cx="110" cy="52" r="2" fill={`url(#${g}gold)`} />
            <circle cx="110" cy="56" r="1.3" fill="#b3122e" />
            <path className="d-eye" d="M102 60 q3 -2.5 6 0 q-3 1.8 -6 0Z M112 60 q3 -2.5 6 0 q-3 1.8 -6 0Z" fill="#fff" stroke="#120806" strokeWidth="1" />
            <circle className="d-iris" cx="105" cy="60" r="1.2" fill="#120806" /><circle className="d-iris" cx="115" cy="60" r="1.2" fill="#120806" />
            <path d="M106 69 q4 2.5 8 0" stroke="#8e1b25" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="97.5" cy="64" r="2.4" fill={`url(#${g}gold)`} /><circle cx="122.5" cy="64" r="2.4" fill={`url(#${g}gold)`} />
            <path d="M97.5 66 l-2 5 h4 z M122.5 66 l-2 5 h4 z" fill={`url(#${g}gold)`} />
          </g>
        </g>
      </g>
    </svg>
  );
}

/* Hero backdrop: a troupe of dancers on a stage glow, behind the hero text. */
export function HeroDancers() {
  const ref = useRef(null);
  const on = useOnScreen(ref);
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className={`hero-dancers ${on && !reduce ? "" : "paused"}`} aria-hidden="true">
      <div className="hd-glow" />
      <Dancer className="hd-1" delay={0} />
      <Dancer className="hd-2" delay={-2.7} silk="#1f6f6b" silk2="#0f3f3c" />
      <Dancer className="hd-3" delay={-5.4} silk="#b4532a" silk2="#7a3212" />
    </div>
  );
}

/* --------------------------------------------------- marigold toran ---- */
export function Toran({ n = 60 }) {
  return (
    <div className="toran" aria-hidden="true">
      <svg viewBox={`0 0 ${n * 40} 70`} preserveAspectRatio="xMinYMin slice">
        <path d={`M0 6 ${Array.from({ length: n }).map((_, i) => `Q${i * 40 + 20} 30 ${i * 40 + 40} 6`).join(" ")}`} stroke="#b4532a" strokeWidth="2" fill="none" />
        {Array.from({ length: n }).map((_, i) => (
          <g key={i} transform={`translate(${i * 40 + 20} 18)`}><g className="t-drop" style={{ "--i": i }}>
            <path d="M0 0 L0 22" stroke="#7a4a12" strokeWidth="1.2" />
            {[0, 7, 14].map((y, k) => <circle key={k} cy={y + 2} r="5" fill={k === 1 ? "#f2a516" : "#ea7a10"} />)}
            <path d="M0 22 q-7 10 0 22 q7 -12 0 -22Z" fill={i % 2 ? "#2f7d3b" : "#3f9a4a"} />
          </g></g>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------- mandala ------- */
export function Mandala({ className = "" }) {
  const petals = (n, r, len, w) => Array.from({ length: n }).map((_, i) => (
    <ellipse key={i} cx="0" cy={-r} rx={w} ry={len} transform={`rotate(${(360 / n) * i})`} />
  ));
  return (
    <svg viewBox="-110 -110 220 220" className={`mandala ${className}`} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.1">
        <circle r="104" /><circle r="96" strokeDasharray="2 5" />
        <g>{petals(32, 82, 12, 5)}</g>
        <circle r="66" />
        <g>{petals(16, 52, 13, 7)}</g>
        <circle r="36" strokeDasharray="1 4" />
        <g>{petals(8, 22, 10, 6)}</g>
        <circle r="8" />
      </g>
    </svg>
  );
}

/* -------------------------------------------------- marigold petals ---- */
export function Petals({ n = 9 }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="petals" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <i key={i} style={{ left: `${(i * 23 + 7) % 100}%`, animationDelay: `${-(i * 1.7) % 12}s`, animationDuration: `${11 + (i % 4) * 2}s`,
          background: i % 3 ? "#f29a12" : "#e8601a", transform: `scale(${0.7 + (i % 3) * 0.25})` }} />
      ))}
    </div>
  );
}

/* ------------------------------------------------ regional greeting ---- */
const GREET = [["ಸುಸ್ವಾಗತ", "Suswagata · Kannada"], ["வணக்கம்", "Vanakkam · Tamil"], ["जोहार", "Johar · Jharkhand"], ["स्वागतम्", "Swagatam · Sanskrit"]];
export function Greeting() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % GREET.length), 2600); return () => clearInterval(t); }, []);
  return (
    <span className="greeting" aria-live="off">
      <AnimatePresence mode="wait">
        <motion.span key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45 }}>
          <b lang="und" dir="auto">{GREET[i][0]}</b><small>{GREET[i][1]}</small>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------------------------------------------------- kolam divider ---- */
export function Kolam() {
  return <div className="kolam" aria-hidden="true"><span /><i /><span /></div>;
}
