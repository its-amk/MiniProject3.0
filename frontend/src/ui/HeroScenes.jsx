/* Rotating hero: landmarks of Mysuru, Salem and Dhanbad cross-fade every few seconds, each in its
   state's theme, and the whole scene tilts with the pointer. */
import { useEffect, useState } from "react";
import { PHOTOS } from "../photos";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useTransform } from "framer-motion";
import Art from "./Art";
import { patternUrl, sceneColors, stateTheme } from "../themes";
import { ease } from "./kit";

export const SCENES = [
  ["palace", "Mysuru Palace", "Mysuru, Karnataka", "karnataka", "/tourism/mysuru-palace"],
  ["fort", "Sankagiri Fort", "Salem, Tamil Nadu", "tamil-nadu", "/tourism/sankagiri-fort"],
  ["dam", "Maithon Dam", "Dhanbad, Jharkhand", "jharkhand", "/tourism/maithon-dam"],
  ["hill", "Chamundi Hills", "Mysuru, Karnataka", "karnataka", "/tourism/chamundi-hills"],
  ["hill", "Yercaud Hills", "Salem, Tamil Nadu", "tamil-nadu", "/tourism/yercaud"],
  ["falls", "Bhatinda Falls", "Dhanbad, Jharkhand", "jharkhand", "/tourism/bhatinda-falls"],
  ["gallery", "Jaganmohan Palace", "Mysuru, Karnataka", "karnataka", "/tourism/jaganmohan-palace"],
  ["temple", "Shevaroy Temple", "Salem, Tamil Nadu", "tamil-nadu", "/tourism/shevaroy-temple"],
  ["lake", "Topchanchi Lake", "Dhanbad, Jharkhand", "jharkhand", "/tourism/topchanchi-lake"],
];

export default function HeroScenes({ mx, my }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const rx = useTransform(my, (v) => v * -0.35), ry = useTransform(mx, (v) => v * 0.35);
  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setI((x) => (x + 1) % SCENES.length), 4800);
    return () => clearTimeout(t);
  }, [i, reduce]);
  const [motif, name, place, st, to] = SCENES[i];
  return (
    <motion.div className="hero-art hero-scenes" style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}>
      <AnimatePresence initial={false}>
        <motion.div key={i} className="hs-layer" initial={{ opacity: 0, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 1.4, ease }}>
          <Art motif={motif} colors={sceneColors(stateTheme(st))} title={name} photo={PHOTOS[to.split("/").pop()]} />
        </motion.div>
      </AnimatePresence>
      <div className="hs-band" style={{ background: `${patternUrl(stateTheme(st).pattern, "rgba(255,255,255,.22)", "rgba(255,255,255,.12)")}, ${stateTheme(st).primary}` }} />
      <AnimatePresence mode="wait">
        <motion.div key={name} className="hs-caption" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.6, ease }}>
          <span>Now showing</span>
          <Link to={to}><b>{name}</b></Link>
          <small>{place}{PHOTOS[to.split("/").pop()] ? ` · Photo: ${PHOTOS[to.split("/").pop()].by}` : ""}</small>
        </motion.div>
      </AnimatePresence>
      <div className="hs-dots">{SCENES.map((s, k) => <button key={k} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Show ${s[1]}`} />)}</div>
    </motion.div>
  );
}
