import { photoFor } from "../photos";
/* Resolution-independent illustrations for crafts, destinations and regions.
   Pure SVG → razor-sharp at any size (4K / retina) and zero image weight.
   If a record has a real image_url (added by an admin), that photo is used instead. */
import { useId, useState } from "react";
import { motion, useTransform } from "framer-motion";

const useTransformSafe = (v, k) => useTransform(v, (n) => n * k); // eslint-disable-line react-hooks/rules-of-hooks

const GOLD = "#d4ad62";
const IVORY = "#fbf7ef";

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + 255 * amt)));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((c) => c.toString(16).padStart(2, "0")).join("");
};

const PALETTE = {
  silk: ["#7a1f2b", "#4d0f19"], inlay: ["#4a2416", "#22100a"], painting: ["#5c1520", "#2b0a10"],
  cards: ["#1f5c55", "#0f302c"], carving: ["#7b4a22", "#3a210e"], venpattu: ["#f4ecdc", "#e3d3b4"],
  loom: ["#2e4d6b", "#162638"], anklet: ["#3c4049", "#1b1d22"], bamboo: ["#5f6b2e", "#2c3313"],
  pottery: ["#a5532c", "#5a2913"], metal: ["#6b4a1c", "#2e1f0b"], generic: ["#5c4a3a", "#2a2018"],
  palace: ["#e9a35b", "#7a1f2b"], hill: ["#8fb3a0", "#1f5c55"], zoo: ["#9cb879", "#2f5233"],
  gallery: ["#c78f63", "#5c1520"], temple: ["#efb46e", "#8a3b1c"], fort: ["#d7a26f", "#6b3a1f"],
  dam: ["#9cc3cf", "#1f4f63"], lake: ["#b9d4cf", "#2a5e5a"], falls: ["#a9cdbf", "#244b3f"],
  stupa: ["#f1c98a", "#8a4a22"], dome: ["#f4b183", "#6b2a3a"], church: ["#b9d0e6", "#2e4d6b"],
  garden: ["#c9dca0", "#3f6b33"], beach: ["#ffd9a0", "#2f7f95"], gate: ["#f3b77a", "#7a3a1f"],
  minar: ["#f7c48c", "#6b3a1f"], bluepottery: ["#e9f0fb", "#c5d6ef"], chikan: ["#f6f1e7", "#ddd2bd"],
  zardozi: ["#3b1546", "#1c0a22"], kasavu: ["#f6efdc", "#e6d8b6"], toys: ["#f2b544", "#b5651d"],
};
const LIGHT = ["palace", "hill", "zoo", "gallery", "temple", "fort", "dam", "lake", "falls", "venpattu", "stupa", "dome",
  "church", "garden", "beach", "gate", "minar", "bluepottery", "chikan", "kasavu", "toys"];

function Defs({ id, a, b, grain = true }) {
  return (
    <defs>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
      <radialGradient id={`${id}v`} cx="0.5" cy="0.35" r="0.85">
        <stop offset="0.5" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.35" />
      </radialGradient>
      {grain && (
        <pattern id={`${id}d`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill="#fff" opacity="0.07" />
        </pattern>
      )}
      <pattern id={`${id}z`} width="40" height="22" patternUnits="userSpaceOnUse">
        <path d="M0 22 L10 6 L20 22 L30 6 L40 22" fill="none" stroke={GOLD} strokeWidth="1.6" />
        <circle cx="10" cy="3" r="1.6" fill={GOLD} />
        <circle cx="30" cy="3" r="1.6" fill={GOLD} />
      </pattern>
    </defs>
  );
}

const Border = ({ id, y = 430 }) => (
  <g>
    <rect x="0" y={y} width="800" height="70" fill="#000" opacity="0.18" />
    <line x1="0" y1={y + 4} x2="800" y2={y + 4} stroke={GOLD} strokeWidth="2" />
    <rect x="0" y={y + 14} width="800" height="22" fill={`url(#${id}z)`} />
    <line x1="0" y1={y + 44} x2="800" y2={y + 44} stroke={GOLD} strokeWidth="1" opacity=".7" />
  </g>
);

const Flower = ({ cx, cy, r, petals = 8, fill, stroke, sw = 1.4 }) => (
  <g transform={`translate(${cx} ${cy})`}>
    {Array.from({ length: petals }).map((_, i) => (
      <path key={i} transform={`rotate(${(360 / petals) * i})`}
        d={`M0 0 C ${r * 0.35} ${-r * 0.3}, ${r * 0.35} ${-r * 0.8}, 0 ${-r} C ${-r * 0.35} ${-r * 0.8}, ${-r * 0.35} ${-r * 0.3}, 0 0 Z`}
        fill={fill} stroke={stroke} strokeWidth={sw} />
    ))}
    <circle r={r * 0.16} fill={stroke || fill} />
  </g>
);

const gopuram = (cx, base, w, h, tiers = 6) => {
  let d = "";
  for (let i = 0; i < tiers; i++) {
    const tw = w * (1 - i / (tiers + 1.2)), th = h / tiers;
    const y = base - i * th;
    d += `M${cx - tw / 2} ${y} L${cx - tw / 2 + 8} ${y - th} L${cx + tw / 2 - 8} ${y - th} L${cx + tw / 2} ${y} Z `;
  }
  const top = base - h;
  return d + `M${cx - w * 0.16} ${top} Q${cx} ${top - 42} ${cx + w * 0.16} ${top} Z`;
};

const dome = (cx, base, r) => `M${cx - r} ${base} Q${cx - r} ${base - r * 1.25} ${cx} ${base - r * 1.7} Q${cx + r} ${base - r * 1.25} ${cx + r} ${base} Z`;

function Motif({ m, id, a }) {
  switch (m) {
    case "silk":
      return (
        <g>
          {Array.from({ length: 26 }).map((_, i) => (
            <path key={i} d={`M${-200 + i * 40} 0 L${100 + i * 40} 500`} stroke="#fff" strokeOpacity=".05" strokeWidth="14" />
          ))}
          <path d="M120 430 C 220 160, 420 120, 520 60 C 600 20, 700 40, 820 10 L820 430 Z" fill={shade(a, 0.08)} opacity=".9" />
          <path d="M120 430 C 220 160, 420 120, 520 60 C 600 20, 700 40, 820 10" fill="none" stroke={GOLD} strokeWidth="3" />
          <path d="M150 430 C 250 190, 440 150, 540 92 C 620 52, 710 70, 820 44" fill="none" stroke={GOLD} strokeWidth="1.2" opacity=".7" />
          {Array.from({ length: 9 }).map((_, i) => <Flower key={i} cx={260 + i * 62} cy={300 - i * 24} r={14} fill="none" stroke={GOLD} sw={1.2} />)}
          <Border id={id} />
        </g>
      );
    case "inlay":
      return (
        <g>
          <rect x="140" y="60" width="520" height="380" rx="18" fill="none" stroke="#e8cfa4" strokeWidth="3" opacity=".8" />
          <rect x="160" y="80" width="480" height="340" rx="12" fill="none" stroke="#e8cfa4" strokeWidth="1" opacity=".5" />
          <Flower cx={400} cy={250} r={120} petals={12} fill="#e8cfa4" stroke="#b98d55" sw={1.5} />
          <Flower cx={400} cy={250} r={62} petals={8} fill="#f6e4c4" stroke="#8a5a2c" />
          {[[200, 130], [600, 130], [200, 370], [600, 370]].map(([x, y], i) => <Flower key={i} cx={x} cy={y} r={30} petals={6} fill="#d8b884" stroke="#8a5a2c" sw={1} />)}
          {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={180 + i * 29.3} cy={250 + Math.sin(i) * 0} r="2" fill="#e8cfa4" opacity=".5" />)}
        </g>
      );
    case "painting":
      return (
        <g>
          <path d="M250 450 L250 200 Q250 70 400 60 Q550 70 550 200 L550 450 Z" fill={GOLD} opacity=".95" />
          <path d="M275 450 L275 205 Q275 95 400 86 Q525 95 525 205 L525 450 Z" fill="#3a0c14" />
          <path d="M300 450 L300 215 Q300 120 400 112 Q500 120 500 215 L500 450 Z" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx="400" cy="230" r="62" fill="none" stroke={GOLD} strokeWidth="4" />
          <circle cx="400" cy="230" r="44" fill={GOLD} opacity=".25" />
          {Array.from({ length: 24 }).map((_, i) => {
            const t = (i / 24) * Math.PI * 2;
            return <circle key={i} cx={400 + Math.cos(t) * 80} cy={230 + Math.sin(t) * 80} r="3.2" fill={GOLD} />;
          })}
          <path d="M350 450 Q350 330 400 310 Q450 330 450 450 Z" fill={GOLD} opacity=".35" />
          {[150, 650].map((x) => <g key={x}><rect x={x - 14} y="140" width="28" height="310" fill={GOLD} opacity=".2" /><Flower cx={x} cy={120} r={24} fill="none" stroke={GOLD} /></g>)}
        </g>
      );
    case "cards":
      return (
        <g>
          {[[300, 230, -10], [430, 260, 8], [540, 200, 18]].map(([x, y, r], i) => (
            <g key={i} transform={`rotate(${r} ${x} ${y})`}>
              <circle cx={x} cy={y} r="108" fill="#f3e6c8" stroke={GOLD} strokeWidth="5" />
              <circle cx={x} cy={y} r="92" fill="none" stroke="#7a1f2b" strokeWidth="2" />
              <Flower cx={x} cy={y} r={60} petals={i === 1 ? 10 : 8} fill={["#7a1f2b", "#1f5c55", "#b88a3b"][i]} stroke="#3a1a0c" sw={1} />
            </g>
          ))}
        </g>
      );
    case "carving":
      return (
        <g>
          <path d={gopuram(400, 450, 360, 340, 7)} fill="#d9a86c" stroke="#5a3415" strokeWidth="2" />
          {Array.from({ length: 7 }).map((_, i) => (
            <g key={i}>{Array.from({ length: 7 - i }).map((_, j) => <rect key={j} x={400 - (7 - i) * 20 + j * 40 + 10} y={450 - i * 48.5 - 36} width="18" height="26" rx="9" fill="#5a3415" opacity=".55" />)}</g>
          ))}
          {[120, 680].map((x) => <g key={x}><circle cx={x} cy="390" r="56" fill="none" stroke="#d9a86c" strokeWidth="10" /><circle cx={x} cy="390" r="10" fill="#d9a86c" />{Array.from({ length: 8 }).map((_, i) => <line key={i} x1={x} y1="390" x2={x + Math.cos(i * 0.785) * 52} y2={390 + Math.sin(i * 0.785) * 52} stroke="#d9a86c" strokeWidth="4" />)}</g>)}
        </g>
      );
    case "venpattu":
      return (
        <g>
          {Array.from({ length: 40 }).map((_, i) => <line key={i} x1={i * 20} y1="0" x2={i * 20} y2="500" stroke="#c9b38a" strokeOpacity=".25" />)}
          <rect x="0" y="320" width="800" height="110" fill={GOLD} opacity=".9" />
          <rect x="0" y="332" width="800" height="86" fill="#b8892f" />
          <rect x="0" y="352" width="800" height="22" fill={`url(#${id}z)`} style={{ filter: "brightness(1.6)" }} />
          <line x1="0" y1="392" x2="800" y2="392" stroke="#7a1f2b" strokeWidth="3" />
          <line x1="0" y1="300" x2="800" y2="300" stroke="#7a1f2b" strokeWidth="2" />
          <line x1="0" y1="450" x2="800" y2="450" stroke={GOLD} strokeWidth="6" />
          {Array.from({ length: 12 }).map((_, i) => <Flower key={i} cx={40 + i * 68} cy={160 + (i % 2) * 40} r={12} fill="none" stroke="#c9a45a" sw={1.2} />)}
        </g>
      );
    case "loom":
      return (
        <g>
          {Array.from({ length: 34 }).map((_, i) => <line key={i} x1={130 + i * 16} y1="40" x2={130 + i * 16} y2="440" stroke="#dbe5ee" strokeWidth="1.5" opacity=".55" />)}
          {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="120" y={250 + i * 15} width="560" height="8" fill={i % 3 === 0 ? GOLD : "#e9eef3"} opacity={i % 3 === 0 ? 0.9 : 0.75} />)}
          <rect x="100" y="30" width="600" height="16" rx="8" fill="#a7774a" />
          <rect x="100" y="440" width="600" height="16" rx="8" fill="#a7774a" />
          <path d="M300 220 L500 220 L530 232 L500 244 L300 244 L270 232 Z" fill="#c48a52" stroke="#6f4523" strokeWidth="2" />
        </g>
      );
    case "anklet":
      return (
        <g>
          <path d="M80 140 Q400 520 720 140" fill="none" stroke="#e7e9ee" strokeWidth="2" opacity=".5" />
          {Array.from({ length: 30 }).map((_, i) => {
            const t = i / 29, x = 80 + t * 640, y = 140 + 4 * 190 * t * (1 - t) * 1.0;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="11" fill="none" stroke="#e7e9ee" strokeWidth="3.2" />
                {i % 3 === 1 && <g><line x1={x} y1={y + 10} x2={x} y2={y + 30} stroke="#cfd3da" strokeWidth="2" /><circle cx={x} cy={y + 40} r="10" fill="#dfe2e8" /><circle cx={x} cy={y + 44} r="3" fill="#555" /></g>}
              </g>
            );
          })}
          <Flower cx={400} cy={330} r={30} petals={8} fill="#e7e9ee" stroke="#9aa0aa" />
        </g>
      );
    case "bamboo":
      return (
        <g>
          {[160, 250, 330, 430, 520, 610].map((x, i) => (
            <g key={x}>
              <rect x={x} y={-10 + i * 12} width="34" height="520" rx="10" fill={["#c3c98a", "#a8b06b", "#d4d89e"][i % 3]} opacity=".9" />
              {[90, 200, 310, 420].map((y) => <rect key={y} x={x - 3} y={y + i * 10} width="40" height="7" rx="3" fill="#6e7537" />)}
            </g>
          ))}
          {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${200 + i * 60} ${110 + (i % 3) * 70} q 60 -30 110 5 q -60 12 -110 -5`} fill="#8f9a4c" opacity=".85" />)}
        </g>
      );
    case "pottery":
      return (
        <g>
          {[[250, 440, 1.1], [420, 440, 1.4], [580, 440, 0.95]].map(([x, b, s], i) => (
            <g key={i} transform={`translate(${x} ${b}) scale(${s})`}>
              <path d="M-36 -230 L36 -230 L30 -205 C 95 -175, 110 -80, 70 -20 Q 50 0 0 0 Q -50 0 -70 -20 C -110 -80, -95 -175, -30 -205 Z" fill={["#d27a4b", "#c0643a", "#e09466"][i]} stroke="#5a2913" strokeWidth="2" />
              <path d="M-86 -120 Q 0 -100 86 -120" fill="none" stroke="#f4d9b8" strokeWidth="3" />
              <path d="M-80 -92 Q 0 -74 80 -92" fill="none" stroke="#5a2913" strokeWidth="2" strokeDasharray="6 6" />
            </g>
          ))}
        </g>
      );
    case "metal":
      return (
        <g>
          {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx="400" cy="250" r={28 + i * 22} fill="none" stroke="#d6a95e" strokeWidth="2.2" strokeDasharray={i % 2 ? "3 7" : "none"} opacity={1 - i * 0.08} />)}
          <path d="M400 250 m0 -10 a10 10 0 1 1 -0.1 0 m0 -24 a34 34 0 1 1 -0.1 0 m0 -24 a58 58 0 1 1 -0.1 0" fill="none" stroke="#f0cd8a" strokeWidth="3" />
        </g>
      );
    case "palace":
      return (
        <g>
          <circle cx="560" cy="150" r="70" fill="#ffe1a8" opacity=".85" />
          <g fill="#3b1412">
            <rect x="90" y="300" width="620" height="140" />
            <path d={dome(400, 300, 70)} /><rect x="330" y="240" width="140" height="62" />
            <path d={dome(400, 240, 40)} /><rect x="397" y="150" width="6" height="30" />
            {[170, 630].map((x) => <g key={x}><rect x={x - 30} y="230" width="60" height="72" /><path d={dome(x, 230, 32)} /></g>)}
            {[110, 250, 550, 690].map((x) => <g key={x}><rect x={x - 12} y="260" width="24" height="42" /><path d={dome(x, 260, 14)} /></g>)}
          </g>
          {Array.from({ length: 11 }).map((_, i) => <path key={i} d={`M${120 + i * 54} 440 L${120 + i * 54} 375 Q${142 + i * 54} 345 ${164 + i * 54} 375 L${164 + i * 54} 440 Z`} fill="#ffcf7a" opacity=".85" />)}
          {Array.from({ length: 60 }).map((_, i) => <circle key={i} cx={95 + (i % 30) * 21} cy={i < 30 ? 300 : 352} r="2.2" fill="#ffe6a8" />)}
          <rect x="0" y="440" width="800" height="60" fill="#2a0e0c" />
        </g>
      );
    case "hill":
    case "temple": {
      const temple = m === "temple";
      return (
        <g>
          <circle cx="250" cy="130" r="54" fill="#fff4dc" opacity=".8" />
          <path d="M0 360 Q160 210 330 300 T 800 250 L800 500 L0 500 Z" fill={shade(a, -0.05)} opacity=".7" />
          <path d="M0 420 Q200 270 420 340 T 800 330 L800 500 L0 500 Z" fill={shade(a, -0.2)} />
          {temple ? <path d={gopuram(560, 300, 120, 170, 5)} fill="#6b2a12" /> : <path d="M480 268 l10 -26 l10 26 Z M470 270 h40 v14 h-40z" fill="#3a2a1a" />}
          {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${30 + i * 58} ${440 - (i % 3) * 8} l14 -40 l14 40 Z`} fill={shade(a, -0.35)} />)}
        </g>
      );
    }
    case "zoo":
      return (
        <g>
          <circle cx="620" cy="120" r="50" fill="#fff6d6" opacity=".8" />
          {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={60 + i * 90} cy={300 + (i % 2) * 30} r={80 + (i % 3) * 18} fill={shade(a, -0.08 - (i % 3) * 0.06)} />)}
          <path d="M0 400 Q400 360 800 400 L800 500 L0 500 Z" fill={shade(a, -0.3)} />
          <path d="M300 400 q0 -70 70 -80 q70 -6 100 30 q20 4 22 40 l-14 0 l-2 -26 q-8 -6 -14 0 l0 36 l-22 0 l0 -30 l-76 0 l0 30 l-22 0 z M480 352 q30 10 26 60" fill={shade(a, -0.42)} stroke={shade(a, -0.42)} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "gallery":
      return (
        <g>
          {Array.from({ length: 5 }).map((_, i) => (
            <g key={i}>
              <path d={`M${80 + i * 135} 440 L${80 + i * 135} 210 Q${140 + i * 135} 130 ${200 + i * 135} 210 L${200 + i * 135} 440 Z`} fill="#2b0a10" opacity=".55" />
              <rect x={105 + i * 135} y="250" width="70" height="90" fill={GOLD} opacity=".85" />
              <rect x="111" y="256" width="58" height="78" transform={`translate(${i * 135} 0)`} fill={["#7a1f2b", "#1f5c55", "#8a5a1c", "#5c1520", "#2e4d6b"][i]} />
            </g>
          ))}
          <rect x="0" y="440" width="800" height="60" fill="#2b0a10" opacity=".7" />
        </g>
      );
    case "fort":
      return (
        <g>
          <circle cx="600" cy="120" r="46" fill="#fff0d0" opacity=".85" />
          <path d="M0 500 L0 360 Q200 180 400 200 Q600 180 800 340 L800 500 Z" fill={shade(a, -0.1)} />
          <path d="M180 300 L180 250 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 L620 300 Z" fill={shade(a, -0.35)} />
          <rect x="370" y="200" width="60" height="60" fill={shade(a, -0.4)} />
          <path d="M0 500 L0 420 Q400 330 800 420 L800 500 Z" fill={shade(a, -0.3)} />
        </g>
      );
    case "dam":
    case "lake":
    case "falls": {
      return (
        <g>
          <circle cx="200" cy="120" r="50" fill="#fffbe8" opacity=".85" />
          <path d="M0 300 Q200 180 400 250 T 800 220 L800 330 L0 330 Z" fill={shade(a, -0.1)} />
          <rect x="0" y="320" width="800" height="180" fill={shade(a, 0.1)} />
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={40 + (i * 67) % 760} y1={350 + i * 12} x2={110 + (i * 67) % 760} y2={350 + i * 12} stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />)}
          {m === "dam" && <g><path d="M120 320 L680 320 L700 360 L100 360 Z" fill="#e6e1d6" />{Array.from({ length: 12 }).map((_, i) => <rect key={i} x={130 + i * 46} y="326" width="26" height="28" rx="4" fill={shade(a, -0.25)} />)}</g>}
          {m === "falls" && <g><path d="M300 120 L500 120 L540 330 L260 330 Z" fill={shade(a, -0.35)} />{Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${340 + i * 9} 130 Q${336 + i * 9} 240 ${330 + i * 11} 330`} stroke="#f1fbff" strokeWidth="3" fill="none" opacity=".85" />)}</g>}
          {m === "lake" && Array.from({ length: 10 }).map((_, i) => <g key={i}><path d={`M${30 + i * 82} 320 l18 -70 l18 70 Z`} fill={shade(a, -0.35)} /><path d={`M${30 + i * 82} 322 l18 50 l18 -50 Z`} fill={shade(a, -0.1)} opacity=".5" /></g>)}
        </g>
      );
    }

    case "stupa":
      return (
        <g>
          <circle cx="600" cy="120" r="50" fill="#fff3d6" opacity=".85" />
          <path d="M0 420 Q400 360 800 420 L800 500 L0 500 Z" fill={shade(a, -0.25)} />
          <rect x="230" y="380" width="340" height="40" fill="#f6ead2" />
          <path d="M260 380 Q260 200 400 190 Q540 200 540 380 Z" fill="#fbf3e2" />
          <path d="M260 380 Q260 200 400 190 Q540 200 540 380 Z" fill="none" stroke="#d9c4a0" strokeWidth="3" />
          <rect x="370" y="150" width="60" height="40" fill="#e9d7b6" />
          {[0, 1, 2].map((i) => <rect key={i} x={384 + i * 4} y={110 - i * 16} width={32 - i * 8} height="10" fill="#d4ad62" />)}
          <rect x="397" y="60" width="6" height="40" fill="#8a5a1c" />
          {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={240 + i * 38} y="388" width="6" height="32" fill="#d9c4a0" />)}
        </g>
      );
    case "dome":
      return (
        <g>
          <circle cx="160" cy="110" r="46" fill="#fff0d8" opacity=".8" />
          <rect x="140" y="300" width="520" height="140" fill="#fbf4ea" />
          <path d={dome(400, 300, 95)} fill="#fffaf2" stroke="#e3d2bb" strokeWidth="3" />
          <rect x="396" y="120" width="8" height="40" fill="#d4ad62" />
          {[180, 620].map((x) => <g key={x}><rect x={x - 26} y="230" width="52" height="72" fill="#f6ecdd" /><path d={dome(x, 230, 28)} fill="#fffaf2" /></g>)}
          {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${170 + i * 60} 440 L${170 + i * 60} 360 Q${190 + i * 60} 330 ${210 + i * 60} 360 L${210 + i * 60} 440 Z`} fill={shade(a, -0.3)} opacity=".55" />)}
          <rect x="0" y="440" width="800" height="60" fill={shade(a, -0.35)} />
        </g>
      );
    case "church":
      return (
        <g>
          <path d="M0 440 Q400 400 800 440 L800 500 L0 500 Z" fill={shade(a, -0.3)} />
          <rect x="280" y="230" width="240" height="210" fill="#fdfbf6" />
          <path d="M270 232 L400 150 L530 232 Z" fill="#f4efe6" />
          {[300, 470].map((x) => <g key={x}><rect x={x - 22} y="130" width="44" height="310" fill="#fffdf8" /><path d={`M${x - 26} 132 L${x} 80 L${x + 26} 132 Z`} fill="#eae2d4" /><rect x={x - 2} y="60" width="4" height="22" fill="#b88a3b" /><rect x={x - 8} y="66" width="16" height="4" fill="#b88a3b" /></g>)}
          <path d="M370 440 L370 340 Q400 300 430 340 L430 440 Z" fill={shade(a, -0.2)} />
          <circle cx="400" cy="270" r="22" fill="none" stroke="#b88a3b" strokeWidth="4" />
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={i * 70} y1="470" x2={i * 70 + 30} y2="470" stroke="#fff" strokeOpacity=".4" strokeWidth="3" />)}
        </g>
      );
    case "garden":
      return (
        <g>
          <circle cx="640" cy="110" r="48" fill="#fff6d6" opacity=".8" />
          <path d="M0 330 L800 330 L800 500 L0 500 Z" fill={shade(a, -0.15)} />
          <path d="M360 330 L440 330 L560 500 L240 500 Z" fill="#cfe5ef" opacity=".85" />
          {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={400} cy={360 + i * 24} r={6 + i * 2} fill="#fff" opacity=".7" />)}
          {[90, 190, 610, 710].map((x, i) => <g key={x}><rect x={x - 5} y="260" width="10" height="80" fill="#5a3a1c" /><ellipse cx={x} cy="230" rx="44" ry="70" fill={shade(a, -0.35 - (i % 2) * 0.05)} /></g>)}
          {Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={60 + i * 75} cy={470 - (i % 2) * 18} r="12" fill={["#e86a6a", "#f2c14e", "#f7f0e0"][i % 3]} />)}
        </g>
      );
    case "beach":
      return (
        <g>
          <circle cx="560" cy="170" r="60" fill="#fff1c2" />
          <rect x="0" y="260" width="800" height="120" fill={shade(a, 0.05)} />
          {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M${-40 + i * 90} ${300 + (i % 3) * 22} q22 -12 44 0 t44 0`} stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" />)}
          <path d="M0 380 Q400 340 800 390 L800 500 L0 500 Z" fill="#f3d9a6" />
          <path d="M120 470 Q130 330 160 250" stroke="#6b4423" strokeWidth="10" fill="none" />
          {[[-60, 20], [-20, -10], [30, -12], [60, 18]].map(([dx, dy], i) => <path key={i} d={`M160 250 q${dx} ${dy - 30} ${dx * 2} ${dy + 20}`} stroke="#2f6b3a" strokeWidth="9" fill="none" strokeLinecap="round" />)}
        </g>
      );
    case "gate":
      return (
        <g>
          <circle cx="400" cy="230" r="150" fill="#ffe3b0" opacity=".55" />
          <path d="M220 440 L220 170 L580 170 L580 440 L470 440 L470 300 Q400 200 330 300 L330 440 Z" fill={shade(a, -0.35)} />
          <rect x="200" y="140" width="400" height="34" fill={shade(a, -0.4)} />
          {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={210 + i * 45} y="120" width="26" height="22" fill={shade(a, -0.4)} />)}
          <rect x="0" y="440" width="800" height="60" fill={shade(a, -0.45)} />
          {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={232 + i * 25.5} cy="157" r="3" fill="#ffd27a" />)}
        </g>
      );
    case "minar":
      return (
        <g>
          <circle cx="400" cy="250" r="170" fill="#ffe6b8" opacity=".5" />
          <rect x="250" y="250" width="300" height="190" fill={shade(a, -0.3)} />
          <path d="M330 440 L330 340 Q400 270 470 340 L470 440 Z" fill="#ffd9a0" opacity=".7" />
          {[250, 550].map((x) => <g key={x} fill={shade(a, -0.38)}><rect x={x - 22} y="120" width="44" height="320" />{[170, 230, 290].map((y) => <rect key={y} x={x - 30} y={y} width="60" height="8" />)}<path d={dome(x, 120, 24)} /><rect x={x - 2} y="70" width="4" height="22" /></g>)}
          <rect x="0" y="440" width="800" height="60" fill={shade(a, -0.45)} />
        </g>
      );
    case "bluepottery":
      return (
        <g>
          {[[260, 1], [420, 1.3], [580, 0.95]].map(([x, sc], i) => (
            <g key={i} transform={`translate(${x} 440) scale(${sc})`}>
              <path d="M-32 -220 L32 -220 L26 -196 C 90 -170, 104 -80, 66 -20 Q 46 0 0 0 Q -46 0 -66 -20 C -104 -80, -90 -170, -26 -196 Z" fill="#fbfdff" stroke="#1d4fa3" strokeWidth="3" />
              <Flower cx={0} cy={-100} r={44} petals={8} fill="#2a63c6" stroke="#0f3a85" sw={1} />
              <path d="M-80 -150 Q 0 -134 80 -150" fill="none" stroke="#1f9a8a" strokeWidth="5" />
              <path d="M-76 -40 Q 0 -26 76 -40" fill="none" stroke="#1d4fa3" strokeWidth="4" strokeDasharray="8 6" />
            </g>
          ))}
        </g>
      );
    case "chikan":
    case "kasavu":
      return (
        <g>
          {Array.from({ length: 40 }).map((_, i) => <line key={i} x1={i * 20} y1="0" x2={i * 20} y2="500" stroke="#c9b38a" strokeOpacity=".22" />)}
          {m === "kasavu" ? <g><rect x="0" y="360" width="800" height="70" fill="#d4ad62" /><rect x="0" y="378" width="800" height="10" fill="#b8892f" /><rect x="0" y="402" width="800" height="6" fill="#b8892f" /></g>
            : Array.from({ length: 5 }).map((_, r) => Array.from({ length: 7 }).map((_, c) => <Flower key={`${r}${c}`} cx={60 + c * 115 + (r % 2) * 57} cy={60 + r * 95} r={26} petals={6} fill="none" stroke="#bfb29a" sw={1.6} />))}
          {m === "kasavu" && Array.from({ length: 10 }).map((_, i) => <Flower key={i} cx={40 + i * 80} cy={180} r={14} fill="none" stroke="#c9a45a" sw={1.2} />)}
        </g>
      );
    case "zardozi":
      return (
        <g>
          {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 6 }).map((_, c) => (
            <g key={`${r}${c}`}><Flower cx={80 + c * 130 + (r % 2) * 65} cy={70 + r * 120} r={34} petals={8} fill="none" stroke="#e6c06a" sw={2} />
              <circle cx={80 + c * 130 + (r % 2) * 65} cy={70 + r * 120} r="5" fill="#f3dca0" /></g>)))}
          <path d="M0 470 L800 470" stroke="#e6c06a" strokeWidth="6" strokeDasharray="2 10" strokeLinecap="round" />
        </g>
      );
    case "toys":
      return (
        <g>
          <path d="M0 420 L800 420 L800 500 L0 500 Z" fill="#8a4a16" />
          {[[220, "#c0392b"], [400, "#1f5c55"], [580, "#2e4d6b"]].map(([x, c], i) => (
            <g key={i}>
              <ellipse cx={x} cy={350} rx="70" ry="72" fill={c} /><circle cx={x} cy={240} r="48" fill="#f2c27a" />
              <path d={`M${x - 52} 225 Q${x} 170 ${x + 52} 225`} fill={c} />
              <ellipse cx={x} cy={355} rx="40" ry="12" fill="#f2b544" /><ellipse cx={x} cy={385} rx="52" ry="10" fill="#f7e2b0" />
              <circle cx={x - 16} cy={240} r="5" fill="#2a1a10" /><circle cx={x + 16} cy={240} r="5" fill="#2a1a10" />
            </g>
          ))}
        </g>
      );
    default:
      return (
        <g>
          <Flower cx={400} cy={250} r={150} petals={16} fill="none" stroke={GOLD} sw={1.2} />
          <Flower cx={400} cy={250} r={90} petals={8} fill={GOLD} stroke="none" />
          <circle cx="400" cy="250" r="190" fill="none" stroke={GOLD} strokeWidth="1" strokeDasharray="3 8" />
        </g>
      );
  }
}

/* A real photo layered over the drawn art; if the photo fails to load the art stays visible. */
function PhotoOver({ photo, title, className, children, credit }) {
  const [ok, setOk] = useState(true);
  const src = typeof photo === "string" ? photo : photo.src;
  return (
    <span className={`art-wrap ${className || ""}`}>
      {children}
      {ok && <img src={src} alt={title || ""} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setOk(false)} />}
      {ok && credit && photo.by && <span className="photo-credit">Photo: {photo.by} · Wikimedia Commons</span>}
    </span>
  );
}

export default function Art({ motif = "generic", accent, title, className, image, colors, archival, photo, credit }) {
  const raw = useId().replace(/:/g, "");
  if (photo || image) return <PhotoOver photo={photo || image} title={title} className={className} credit={credit}><Art motif={motif} accent={accent} title={title} colors={colors} archival={archival} /></PhotoOver>;
  const [a0, b0] = PALETTE[motif] || PALETTE.generic;
  const a = accent && !LIGHT.includes(motif)
    ? shade(accent, 0.04) : a0;
  let b = accent && a !== a0 ? shade(accent, -0.22) : b0;
  let base = a0, top = a;
  if (colors) { top = colors[0]; b = colors[1]; base = colors[1]; }
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={title || motif} className={`${className || ""} ${archival ? "archival-svg" : ""}`}>
      <Defs id={raw} a={top} b={b} />
      <rect width="800" height="500" fill={`url(#${raw}g)`} />
      <rect width="800" height="500" fill={`url(#${raw}d)`} />
      <Motif m={motif} id={raw} a={base} />
      <rect width="800" height="500" fill={`url(#${raw}v)`} />
    </svg>
  );
}

/* Region cover art */
const LANDSCAPES = ["hill", "lake", "temple", "fort", "garden", "falls", "beach", "dome"];
export function RegionArt({ slug = "", motif, colors, archival, photo = true, credit }) {
  const map = { mysuru: "palace", salem: "hill", dhanbad: "dam" };
  const h = [...slug].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return <Art motif={motif || map[slug] || LANDSCAPES[h % LANDSCAPES.length]} title={slug} colors={colors} archival={archival} photo={photo && !archival ? photoFor(slug) : null} credit={credit} />;
}

/* Big homepage composite — layered so it can move with the pointer (mx/my motion values). */
export function HeroArt({ mx, my }) {
  const id = useId().replace(/:/g, "");
  const L = (k) => (mx && my ? { x: useTransformSafe(mx, k), y: useTransformSafe(my, k) } : undefined);
  return (
    <svg viewBox="0 0 600 620" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Palace, hills and silk border illustration">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6c77d" /><stop offset=".55" stopColor="#c9573f" /><stop offset="1" stopColor="#5c1520" />
        </linearGradient>
        <pattern id={`${id}z`} width="40" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 22 L10 6 L20 22 L30 6 L40 22" fill="none" stroke={GOLD} strokeWidth="1.6" />
          <circle cx="10" cy="3" r="1.6" fill={GOLD} /><circle cx="30" cy="3" r="1.6" fill={GOLD} />
        </pattern>
      </defs>
      <rect width="600" height="620" fill={`url(#${id}s)`} />
      <motion.g style={L(-0.6)}>
        <g className="sun-pulse"><circle cx="300" cy="250" r="120" fill="#ffe7b0" opacity=".9" /><circle cx="300" cy="250" r="160" fill="#ffe7b0" opacity=".18" /></g>
        {[[0, 120, 1], [4, 150, 0.8], [9, 100, 0.6]].map(([d, y, sc], i) => (
          <g key={i} className="bird" style={{ animationDelay: `${-d}s` }}>
            <path d={`M0 ${y} q8 -8 16 0 q8 -8 16 0`} transform={`scale(${sc})`} stroke="#5c1520" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".7" />
          </g>
        ))}
      </motion.g>
      <motion.g style={L(0.3)}><path d="M-40 360 Q150 260 300 320 T 640 300 L640 640 L-40 640 Z" fill="#8c3a2e" opacity=".7" /></motion.g>
      <motion.g style={L(0.8)}>
        <g fill="#3b1412">
          <rect x="70" y="360" width="460" height="140" />
          <path d={dome(300, 360, 64)} /><rect x="238" y="300" width="124" height="62" />
          <path d={dome(300, 300, 36)} /><rect x="297" y="215" width="6" height="26" />
          {[130, 470].map((x) => <g key={x}><rect x={x - 26} y="300" width="52" height="62" /><path d={dome(x, 300, 28)} /></g>)}
        </g>
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${92 + i * 48} 500 L${92 + i * 48} 440 Q${112 + i * 48} 412 ${132 + i * 48} 440 L${132 + i * 48} 500 Z`} fill="#ffcf7a" opacity=".9" />)}
        {Array.from({ length: 44 }).map((_, i) => <circle key={i} className="twinkle" style={{ animationDelay: `${(i % 11) * 0.23}s` }} cx={76 + (i % 22) * 21.5} cy={i < 22 ? 360 : 410} r="2.2" fill="#ffe6a8" />)}
      </motion.g>
      <rect x="0" y="500" width="600" height="120" fill="#4d0f19" />
      <line x1="0" y1="512" x2="600" y2="512" stroke={GOLD} strokeWidth="2.5" />
      <g className="zari-run"><rect x="0" y="524" width="680" height="22" fill={`url(#${id}z)`} /></g>
      <line x1="0" y1="556" x2="600" y2="556" stroke={GOLD} strokeWidth="1.2" />
      {Array.from({ length: 8 }).map((_, i) => <Flower key={i} cx={40 + i * 75} cy={588} r={13} fill="none" stroke={GOLD} sw={1.2} />)}
    </svg>
  );
}

export function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#7a1f2b" />
      <path d="M8 34 L14 24 L20 34 L26 24 L32 34 L38 24 L44 34" fill="none" stroke={GOLD} strokeWidth="2" transform="translate(-2 0)" />
      <path d="M24 9 Q31 15 24 21 Q17 15 24 9 Z" fill={GOLD} />
      <circle cx="24" cy="15" r="2" fill="#7a1f2b" />
    </svg>
  );
}
