/* "Surprise me" journey: a plane flies across the real map of India from the last
   stop to a random state, which then lights up with a postcard-style card. */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "framer-motion";
import IndiaMap, { MAP } from "./IndiaMap";
import { RegionArt } from "./Art";
import { Icon, ease } from "./kit";
import { Magnetic } from "./motion";
import { sceneColors, stateTheme, themeVars } from "../themes";

const CITY_OF = { karnataka: "mysuru", "tamil-nadu": "salem", jharkhand: "dhanbad" };
const pt = (slug) => (MAP.cities?.[CITY_OF[slug]] || MAP.states[slug]?.m || MAP.states[slug]?.c || [500, 500]);

export default function Journey({ states, places = [] }) {
  const placeOf = Object.fromEntries(places.map((p) => [p.state_slug, p]));
  const reduce = useReducedMotion();
  const box = useRef(null);
  const inView = useInView(box, { margin: "-20%" });
  const pathRef = useRef(null);
  const [from, setFrom] = useState("karnataka");
  const [to, setTo] = useState(null);
  const [plane, setPlane] = useState(null);
  const [flying, setFlying] = useState(false);
  const [touched, setTouched] = useState(false);
  const [trail, setTrail] = useState([]);

  const fly = (target) => {
    if (flying || !states.length) return;
    const pool = states.filter((s) => s.slug !== from && MAP.states[s.slug]);
    const next = target || pool[Math.floor(Math.random() * pool.length)].slug;
    setTo(next); setFlying(true);
  };

  // animate plane along the curve once the path is drawn
  useEffect(() => {
    if (!to || !pathRef.current) return;
    const el = pathRef.current, len = el.getTotalLength();
    const ctrl = animate(0, 1, {
      duration: reduce ? 0.01 : 2.4, ease: [0.45, 0, 0.2, 1],
      onUpdate: (v) => {
        const p = el.getPointAtLength(v * len), q = el.getPointAtLength(Math.min(len, v * len + 2));
        setPlane({ x: p.x, y: p.y, a: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI });
      },
      onComplete: () => { setFlying(false); setTrail((t) => [...t.slice(-5), { from, to }]); setFrom(to); },
    });
    return () => ctrl.stop();
  }, [to]); // eslint-disable-line

  // gentle auto-tour until the visitor takes over
  useEffect(() => {
    if (touched || !inView || flying || reduce) return;
    const t = setTimeout(() => fly(), to ? 6500 : 1600);
    return () => clearTimeout(t);
  }); // eslint-disable-line

  const a = pt(from), b = to ? pt(to) : a;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.max(80, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.35)];
  const d = `M${a[0]} ${a[1]} Q${mid[0]} ${mid[1]} ${b[0]} ${b[1]}`;
  const dest = !flying && to ? states.find((s) => s.slug === to) : null;
  const th = dest ? stateTheme(dest.slug) : null;

  return (
    <div className="journey" ref={box}>
      <div className="journey-map">
        <IndiaMap states={states} highlight={flying ? undefined : to || undefined}
          labels={Object.fromEntries(places.map((p) => [p.state_slug, p.name]))}
          onPick={(s) => { setTouched(true); if (s.slug !== from || !to) fly(s.slug); }}
          tip={(s) => <><b>{placeOf[s.slug]?.name}, {s.name}</b><span>{placeOf[s.slug]?.tagline}</span><span>Tap to fly there</span></>}>
          {trail.map((t, i) => {
            const p = pt(t.from), q = pt(t.to);
            const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - Math.max(80, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.35)];
            return <path key={i} d={`M${p[0]} ${p[1]} Q${m[0]} ${m[1]} ${q[0]} ${q[1]}`} fill="none" stroke="#7a1f2b" strokeWidth="2" strokeDasharray="4 8" opacity={0.15 + (i / trail.length) * 0.35} />;
          })}
          {to && <motion.path key={from + to} ref={pathRef} d={d} fill="none" stroke="#7a1f2b" strokeWidth="3" strokeDasharray="6 9" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 2.4, ease: [0.45, 0, 0.2, 1] }} />}
          <circle cx={a[0]} cy={a[1]} r="7" fill="#7a1f2b" stroke="#fff" strokeWidth="2.5" />
          {plane && flying && (
            <g transform={`translate(${plane.x} ${plane.y}) rotate(${plane.a})`}>
              <circle r="22" fill="#fff" opacity=".85" />
              <path d="M-14 0 L14 0 M2 0 L-6 -12 M2 0 L-6 12 M-12 0 L-16 -6 M-12 0 L-16 6" stroke="#7a1f2b" strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>
          )}
          {dest && <g transform={`translate(${b[0]} ${b[1]})`}><circle r="14" className="gm-pulse" fill="#7a1f2b" /><circle r="8" fill="#d4ad62" stroke="#fff" strokeWidth="3" /></g>}
        </IndiaMap>
      </div>
      <div className="journey-side">
        <span className="eyebrow">Three places, one journey</span>
        <h3 className="journey-title">{flying ? "In the air…" : dest ? `Touchdown: ${placeOf[dest.slug]?.name || dest.name}` : "Where to first?"}</h3>
        <p className="muted">Fly between Mysuru, Salem and Dhanbad — tap a pin or let the plane decide. Every landing reveals the place's theme, crafts and voice.</p>
        <div className="row" style={{ margin: "1.2rem 0" }}>
          <Magnetic><button className="btn gold" disabled={flying} onClick={() => { setTouched(true); fly(); }}>✈ Surprise me</button></Magnetic>
          {!touched && <span className="small muted">Auto-tour is on</span>}
        </div>
        <AnimatePresence mode="wait">
          {dest && (
            <motion.div key={dest.slug} className="journey-card themed" style={themeVars(th)} initial={{ opacity: 0, y: 30, rotateX: -25 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.7, ease }}>
              <div className="jc-art"><RegionArt slug={dest.slug} motif={th.motif} colors={sceneColors(th)} /><span className="theme-band" style={{ height: 10 }} /></div>
              <div className="jc-body">
                <div className="small muted" style={{ fontWeight: 700 }}>{dest.name} · {th.name}</div>
                <b className="jc-name">{placeOf[dest.slug]?.name}</b>
                {dest.quote && <p className="jc-quote" dir="auto">“{dest.quote.text}”<small>{dest.quote.en}</small></p>}
                <div className="meta"><span>{placeOf[dest.slug]?.counts?.skills || 0} crafts</span><span>{placeOf[dest.slug]?.counts?.destinations || 0} heritage places</span><span>{placeOf[dest.slug]?.counts?.products || 0} ODOP products</span></div>
                {placeOf[dest.slug] && <Link to={`/regions/${placeOf[dest.slug].slug}`} className="btn sm" style={{ marginTop: ".8rem" }}>Explore {placeOf[dest.slug].name} <Icon name="arrow" size={15} /></Link>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
