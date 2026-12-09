/* Indian decorative layer: Bharatanatyam dancers, marigold toran, rotating mandala,
   floating marigold petals, regional greetings and kolam dividers.
   All original vector art. Animations use transforms only (cheap to draw), pause
   when off-screen and switch off for visitors who prefer reduced motion. */
import { useEffect, useRef, useState } from "react";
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
/* A Bharatanatyam dancer in araimandi (half-sitting, knees out) with a fan-pleated
   costume, jasmine in her hair, ghungroo bells and arms that move through poses. */
export function Dancer({ pose = 0, delay = 0, skin = "#7a3b22", silk = "#8f1d2c", gold = "#e3b04b", className = "" }) {
  const d = { "--dly": `${delay}s` };
  return (
    <svg viewBox="0 0 220 300" className={`dancer pose-${pose} ${className}`} style={d} aria-hidden="true">
      <g className="d-body">
        {/* far arm (behind) */}
        <g className="d-arm d-arm-l">
          <path d="M84 74 L40 70" stroke={skin} strokeWidth="7" strokeLinecap="round" />
          <path d="M40 70 L22 64" stroke={skin} strokeWidth="7" strokeLinecap="round" />
          <path d="M22 64 l-6 -9 M22 64 l-9 -4 M22 64 l-8 2" stroke={skin} strokeWidth="3" strokeLinecap="round" />
          <circle cx="44" cy="70" r="4" fill={gold} />
        </g>
        {/* legs in araimandi */}
        <path d="M96 138 Q74 160 58 182 L62 232" stroke={skin} strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M124 138 Q146 160 162 182 L158 232" stroke={skin} strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M62 232 l-16 4" stroke={skin} strokeWidth="9" strokeLinecap="round" />
        <path d="M158 232 l16 4" stroke={skin} strokeWidth="9" strokeLinecap="round" />
        {/* ghungroo */}
        {[0, 1, 2, 3].map((i) => <circle key={"gl" + i} cx={56 + i * 3} cy={226 + (i % 2)} r="2.6" fill={gold} />)}
        {[0, 1, 2, 3].map((i) => <circle key={"gr" + i} cx={155 + i * 3} cy={226 + (i % 2)} r="2.6" fill={gold} />)}
        {/* pyjama silk over thighs */}
        <path d="M92 132 Q70 156 56 180 L68 186 Q84 164 104 146 Z" fill={silk} />
        <path d="M128 132 Q150 156 164 180 L152 186 Q136 164 116 146 Z" fill={silk} />
        {/* fan pleats */}
        <g className="d-fan">
          <path d="M110 130 L76 214 Q110 226 144 214 Z" fill={silk} />
          {[-24, -12, 0, 12, 24].map((x, i) => <path key={i} d={`M110 132 L${110 + x * 1.35} 218`} stroke={gold} strokeWidth="1.6" opacity=".85" />)}
          <path d="M76 214 Q110 226 144 214" stroke={gold} strokeWidth="4" fill="none" />
        </g>
        {/* torso and waist belt */}
        <path d="M93 70 Q110 63 127 70 Q122 100 121 132 L99 132 Q98 100 93 70 Z" fill={silk} />
        <path d="M98 125 L122 125" stroke={gold} strokeWidth="6" />
        <path d="M104 74 Q110 96 116 74" stroke={gold} strokeWidth="2.5" fill="none" />
        <circle cx="110" cy="98" r="3" fill={gold} />
        {/* head, hair bun with jasmine, earrings */}
        <g className="d-head">
          <rect x="104" y="54" width="12" height="14" rx="4" fill={skin} />
          <ellipse cx="110" cy="42" rx="14" ry="16" fill={skin} />
          <path d="M96 38 Q110 18 124 38 Q124 26 110 24 Q96 26 96 38Z" fill="#1b0d08" />
          <circle cx="127" cy="34" r="9" fill="#1b0d08" />
          {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={127 + 9 * Math.cos(i * 1.2)} cy={34 + 9 * Math.sin(i * 1.2)} r="2.4" fill="#fffaf0" />)}
          <circle cx="110" cy="27" r="3.2" fill={gold} />
          <circle cx="97" cy="48" r="2.6" fill={gold} />
          <circle cx="110" cy="40" r="1.6" fill="#b3122e" />
        </g>
        {/* near arm (front) */}
        <g className="d-arm d-arm-r">
          <path d="M136 74 L180 70" stroke={skin} strokeWidth="7" strokeLinecap="round" />
          <path d="M180 70 L198 64" stroke={skin} strokeWidth="7" strokeLinecap="round" />
          <path d="M198 64 l6 -9 M198 64 l9 -4 M198 64 l8 2" stroke={skin} strokeWidth="3" strokeLinecap="round" />
          <circle cx="176" cy="70" r="4" fill={gold} />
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
      <Dancer className="hd-1" pose={0} delay={0} />
      <Dancer className="hd-2" pose={1} delay={-0.8} silk="#1f5f5a" />
      <Dancer className="hd-3" pose={2} delay={-1.6} silk="#a8541c" />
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
