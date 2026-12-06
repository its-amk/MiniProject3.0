/* Touristic delights: flip postcards with postage stamps. */
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RegionArt } from "./Art";
import { Icon, ease, useToast } from "./kit";
import { sceneColors, stateTheme } from "../themes";

/* ----------------------------------------------------------------- stamp */
export function Stamp({ slug, name, sub, visited = true, date, size = 150, slam }) {
  const th = stateTheme(slug);
  const id = `st-${slug}-${size}`;
  const reduce = useReducedMotion();
  return (
    <motion.svg viewBox="0 0 200 200" width={size} height={size} className={`pstamp ${visited ? "" : "faint"}`}
      initial={slam && !reduce ? { scale: 2.4, rotate: -30, opacity: 0 } : false}
      animate={{ scale: 1, rotate: visited ? ((name.length * 7) % 20) - 10 : 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }} aria-label={`${name} stamp${visited ? "" : " (not yet visited)"}`}>
      <defs><path id={id} d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0" /></defs>
      <circle cx="100" cy="100" r="92" fill="none" stroke={th.primary} strokeWidth="5" strokeDasharray={visited ? "none" : "6 6"} />
      <circle cx="100" cy="100" r="80" fill={visited ? th.primary : "transparent"} opacity={visited ? 0.1 : 1} stroke={th.primary} strokeWidth="1.5" />
      <text fontSize="14" fontWeight="800" letterSpacing="3" fill={th.primary}><textPath href={`#${id}`}>{`${name.toUpperCase()} • ${sub ? sub.toUpperCase() + " • " : ""}INDIA • `}</textPath></text>
      <g transform="translate(100 98)">
        <path d="M0 -26 Q16 -10 0 6 Q-16 -10 0 -26Z" fill={th.primary} />
        <path d="M-30 22 L-20 8 L-10 22 L0 8 L10 22 L20 8 L30 22" fill="none" stroke={th.secondary === "#e9e2d0" ? th.accent : th.secondary} strokeWidth="3.5" />
      </g>
      {visited && date && <text x="100" y="150" textAnchor="middle" fontSize="12" fontWeight="800" fill={th.primary}>{new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}</text>}
    </motion.svg>
  );
}

/* --------------------------------------------------------------- postcard */
export function Postcard({ slug, title, place, motif, quote, stateName, stateSlug }) {
  const [flipped, setFlipped] = useState(false);
  const toast = useToast();
  const th = stateTheme(stateSlug || slug);
  const copy = async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(`Greetings from ${title}! Exploring ${place} on the Heritage Skills portal.`); toast("Postcard message copied — paste it anywhere"); }
    catch { toast("Copy isn't allowed here — select the text instead", "error"); }
  };
  return (
    <div className="pc-wrap">
      <motion.div className="postcard" onClick={() => setFlipped((f) => !f)} animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.9, ease }} whileHover={{ y: -6 }} role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setFlipped((f) => !f)} aria-label={`Postcard from ${title}. Tap to flip.`}>
        <div className="pc-face pc-front">
          <RegionArt slug={slug} motif={motif} colors={sceneColors(th)} />
          <div className="pc-greet"><span>Greetings from</span><b>{title}</b></div>
          <div className="pc-stampcorner"><Stamp slug={stateSlug || slug} name={stateName || title} size={84} /></div>
          <span className="pc-hint"><Icon name="arrow" size={14} /> tap to flip</span>
        </div>
        <div className="pc-face pc-back">
          <div className="pc-msg">
            {quote ? <><p className="pc-q" dir="auto">“{quote.text}”</p><p className="pc-qe">{quote.en}</p><p className="pc-by">— {quote.by}</p></>
              : <p className="pc-q">Wish you were here!</p>}
          </div>
          <div className="pc-addr">
            <div className="pc-stampbox"><Stamp slug={stateSlug || slug} name={stateName || title} size={92} /></div>
            <div className="pc-line">To: a fellow traveller</div>
            <div className="pc-line">{place}</div>
            <div className="pc-line">India</div>
            <button className="btn xs" onClick={copy}><Icon name="send" size={13} />Copy message</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
