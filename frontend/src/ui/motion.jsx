/* Motion system: smooth scroll, intro, page curtain, cursor, magnetic buttons,
   split-text reveals, parallax and drag rails. Everything switches off when the
   visitor prefers reduced motion, and pointer effects only run with a mouse. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import Lenis from "lenis";
import { Logo } from "./Art";
import { ease } from "./kit";

const finePointer = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------------------------------------------------------- smooth scroll */
export function SmoothScroll() {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || !finePointer() || (navigator.hardwareConcurrency || 8) <= 4) return;   // skip on low-power devices
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    let id;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    window.__lenis = lenis;
    return () => { cancelAnimationFrame(id); lenis.destroy(); window.__lenis = null; };
  }, [reduce]);
  return null;
}
export const scrollTop = () => (window.__lenis ? window.__lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0));

/* ---------------------------------------------------------- intro loader */
export function IntroLoader() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem("hp_intro"); } catch { return true; }
  });
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem("hp_intro", "1"); } catch { /* ignore */ }
    const t = setTimeout(() => setShow(false), reduce ? 200 : 1900);
    return () => clearTimeout(t);
  }, [show, reduce]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="intro" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.9, ease }}>
          <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -10 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.9, ease }}>
            <Logo size={86} />
          </motion.div>
          <div className="intro-word">
            {"Heritage Skills".split("").map((ch, i) => (
              <motion.span key={i} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.7, ease, delay: 0.25 + i * 0.035 }}>{ch === " " ? " " : ch}</motion.span>
            ))}
          </div>
          <motion.div className="intro-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease, delay: 0.3 }} />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 0.8 }} className="intro-sub">Mysuru · Salem · Dhanbad</motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------- page curtain ---- */
export function Curtain({ id }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <motion.div key={id} className="curtain" initial={{ scaleY: 1, originY: 0 }} animate={{ scaleY: 0, transition: { duration: 0.7, ease, delay: 0.05 } }}
      exit={{ scaleY: 1, originY: 1, transition: { duration: 0.45, ease } }}>
      <motion.span className="curtain-mark" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.3 }}><Logo size={46} /></motion.span>
    </motion.div>
  );
}

/* --------------------------------------------------------------- cursor -- */
export function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 }), ry = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 });
  const [state, setState] = useState("");
  const [enabled, setEnabled] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || !finePointer()) return;
    setEnabled(true);
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); };
    const over = (e) => {
      const t = e.target.closest?.("a, button, [role=button], input, textarea, select, .imap-tile");
      setState(!t ? "" : t.matches("input, textarea, select") ? "text" : "link");
    };
    const down = () => setState((s) => s + " down"), up = () => setState((s) => s.replace(" down", ""));
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerdown", down); window.addEventListener("pointerup", up);
    document.documentElement.classList.add("has-cursor");
    return () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [reduce, x, y]);
  if (!enabled) return null;
  return (
    <>
      <motion.div className="cursor-dot" style={{ x, y }} />
      <motion.div className={`cursor-ring ${state}`} style={{ x: rx, y: ry }} />
    </>
  );
}

/* --------------------------------------------------------- magnetic ------ */
export function Magnetic({ children, strength = 0.35 }) {
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 220, damping: 15 }), y = useSpring(0, { stiffness: 220, damping: 15 });
  const move = (e) => {
    if (!finePointer()) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  return (
    <motion.span ref={ref} style={{ x, y, display: "inline-flex" }} onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.span>
  );
}

/* ---------------------------------------------------------- split text --- */
export function SplitText({ text, as = "span", className, delay = 0, style, inView }) {
  const Tag = motion[as] || motion.span;
  const words = String(text).split(" ");
  const anim = inView ? { whileInView: "show", viewport: { once: true, margin: "-60px" } } : { animate: "show" };
  return (
    <Tag className={className} style={style} initial="hide" {...anim} aria-label={text}
      variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}>
      {words.map((w, i) => (
        <span key={i} className="split-mask" aria-hidden="true">
          <motion.span className="split-word" variants={{ hide: { y: "110%", rotate: 6 }, show: { y: 0, rotate: 0, transition: { duration: 0.9, ease } } }}>{w}</motion.span>
          {i < words.length - 1 && " "}
        </span>
      ))}
    </Tag>
  );
}

/* --------------------------------------------------------- parallax ------ */
export function Parallax({ children, speed = 0.2, className, style }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-speed * 100}px`, `${speed * 100}px`]);
  const reduce = useReducedMotion();
  return <motion.div ref={ref} className={className} style={{ ...style, y: reduce ? 0 : y }}>{children}</motion.div>;
}

/* Pointer-follow tilt for big hero art */
export function useMouseParallax(strength = 18) {
  const mx = useSpring(0, { stiffness: 60, damping: 18 }), my = useSpring(0, { stiffness: 60, damping: 18 });
  useEffect(() => {
    if (!finePointer()) return;
    const f = (e) => { mx.set((e.clientX / window.innerWidth - 0.5) * strength); my.set((e.clientY / window.innerHeight - 0.5) * strength); };
    window.addEventListener("pointermove", f, { passive: true });
    return () => window.removeEventListener("pointermove", f);
  }, [mx, my, strength]);
  return [mx, my];
}

/* ---------------------------------------------------------- drag rail ---- */
export function DragRail({ children }) {
  const outer = useRef(null), inner = useRef(null);
  const [limit, setLimit] = useState(0);
  useEffect(() => {
    const calc = () => setLimit(Math.max(0, (inner.current?.scrollWidth || 0) - (outer.current?.clientWidth || 0)));
    calc();
    const ro = new ResizeObserver(calc);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, [children]);
  return (
    <div className="rail" ref={outer}>
      <motion.div className="rail-track" ref={inner} drag="x" dragConstraints={{ left: -limit, right: 0 }} dragElastic={0.08}
        dragTransition={{ bounceStiffness: 300, bounceDamping: 30 }} whileTap={{ cursor: "grabbing" }}>
        {children}
      </motion.div>
    </div>
  );
}

/* Floating gold dust for hero backgrounds */
export function Dust({ n = 8 }) {
  const reduce = useReducedMotion();
  if (reduce || !finePointer()) return null;
  return (
    <div className="dust" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 9}s`, animationDuration: `${9 + (i % 5) * 2}s`, width: 3 + (i % 3) * 2, height: 3 + (i % 3) * 2 }} />
      ))}
    </div>
  );
}
