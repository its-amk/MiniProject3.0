/* Personalised themes: every state/UT has a palette and pattern drawn from its own
   textiles, art and architecture; every district derives a unique variation of its
   state's theme (shifted hue, its own pattern and scene). */

// [theme name, primary, secondary, accent, pattern, scene motif]
export const STATE_THEMES = {
  "andhra-pradesh": ["Kalamkari earth", "#8a3b1f", "#d9a441", "#1e5d4f", "lotus", "stupa"],
  "arunachal-pradesh": ["Dawn-lit ranges", "#b8502a", "#f0b45b", "#2f5d3a", "naga", "hill"],
  assam: ["Muga silk & gamosa", "#a8761f", "#9b1b30", "#1f5c4a", "gamosa", "temple"],
  bihar: ["Madhubani", "#b8302a", "#f2b134", "#1f3b73", "zigzag", "dome"],
  chhattisgarh: ["Bastar dhokra", "#7d5018", "#d4a24c", "#2f4a2a", "dots", "garden"],
  goa: ["Azulejo blue", "#1d4f91", "#e9dcc0", "#d9752b", "tiles", "church"],
  gujarat: ["Bandhani", "#b01d3a", "#f2b61b", "#1a5276", "bandhani", "temple"],
  haryana: ["Harvest wheat", "#a8841c", "#6b8e23", "#7a3b1a", "phulkari", "garden"],
  "himachal-pradesh": ["Kullu weave & pine", "#2f5d50", "#c9b98f", "#b0413e", "kullu", "hill"],
  jharkhand: ["Sohrai walls", "#9a4b28", "#e8cf98", "#2b2b2b", "zigzag", "falls"],
  karnataka: ["Mysore silk", "#7a1f2b", "#d4ad62", "#1f5c55", "zari", "palace"],
  kerala: ["Kasavu & palm", "#1f6b3a", "#c9a227", "#efe4c8", "kasavu", "temple"],
  "madhya-pradesh": ["Gond forest", "#2e7d6b", "#f2c14e", "#b5462e", "dots", "lake"],
  maharashtra: ["Paithani", "#5b2c83", "#1f7a5a", "#d4ad62", "zari", "gate"],
  manipur: ["Moirang phee", "#a8233a", "#e9dfd0", "#1f3b73", "temple", "fort"],
  meghalaya: ["Living-root rain", "#2f6b4f", "#9cc3a5", "#6b4a2e", "waves", "falls"],
  mizoram: ["Puan stripes", "#1f3b73", "#e0b13a", "#a8233a", "stripes", "church"],
  nagaland: ["Naga shawl", "#8e1b1b", "#222222", "#e9e2d0", "naga", "garden"],
  odisha: ["Pattachitra & ikat", "#a8351d", "#f1c25b", "#1d3f6e", "ikat", "temple"],
  punjab: ["Phulkari", "#d39a12", "#b5171d", "#2e6b2f", "phulkari", "garden"],
  rajasthan: ["Pink City", "#bf5546", "#f2b84b", "#1d4e89", "jaali", "palace"],
  sikkim: ["Prayer flags", "#1f5fa8", "#f2c14e", "#c0392b", "flags", "temple"],
  "tamil-nadu": ["Temple kolam", "#951a2e", "#e3a72f", "#2a6f4e", "kolam", "temple"],
  telangana: ["Pochampally ikat", "#3b2d8f", "#e2574c", "#f2c14e", "ikat", "minar"],
  tripura: ["Risa weave", "#9b1d38", "#2f6b4f", "#f2c14e", "stripes", "palace"],
  "uttar-pradesh": ["Awadhi chikan", "#3d5a80", "#e0d6c3", "#b5838d", "jaali", "dome"],
  uttarakhand: ["Himalayan dawn", "#3b6e8f", "#e8dcc2", "#c9673e", "waves", "hill"],
  "west-bengal": ["Red-border white", "#b8151d", "#f3ece0", "#1f3b2e", "kolam", "dome"],
  "andaman-and-nicobar-islands": ["Coral sea", "#127a8a", "#f3d9a6", "#e0603a", "waves", "beach"],
  chandigarh: ["Modernist concrete", "#5f6b73", "#e3dccd", "#d9542b", "grid", "garden"],
  "dadra-and-nagar-haveli-and-daman-and-diu": ["Coastal fort", "#24627a", "#e8d8b0", "#a0522d", "waves", "fort"],
  delhi: ["Red sandstone", "#9e2a2b", "#e9c46a", "#264653", "jaali", "gate"],
  "jammu-and-kashmir": ["Chinar & Dal", "#b3401f", "#2a5d8f", "#e9dcc3", "lotus", "lake"],
  ladakh: ["High-desert monastery", "#a8322d", "#e9d8a6", "#2f5d8a", "flags", "stupa"],
  lakshadweep: ["Lagoon", "#0f8b8d", "#f5e6c8", "#e07a5f", "waves", "beach"],
  puducherry: ["French quarter", "#d9962f", "#f4efe4", "#2b5c8a", "tiles", "beach"],
};
const FALLBACK = ["Heritage", "#7a1f2b", "#d4ad62", "#1f5c55", "dots", "hill"];

/* ---------------------------------------------------------------- colour */
const hexToHsl = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
};
const clamp = (v) => Math.max(0, Math.min(100, v));
const clampL = (v) => Math.max(10, Math.min(94, v));
const hsl = (h, s, l) => {   // returns #rrggbb so it can be shaded further by the art engine
  h = ((h % 360) + 360) % 360; s = clamp(s) / 100; l = clampL(l) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const hashOf = (str = "") => [...str].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 2166136261);

/* --------------------------------------------------------------- patterns */
const svgUrl = (inner, w = 40, h = 40) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${inner}</svg>`)}")`;

export function patternUrl(kind, c1 = "#d4ad62", c2 = "#ffffff") {
  switch (kind) {
    case "bandhani": return svgUrl(`<circle cx='6' cy='6' r='2.2' fill='${c1}'/><circle cx='26' cy='16' r='2.2' fill='${c1}'/><circle cx='12' cy='30' r='2' fill='${c2}'/><circle cx='34' cy='34' r='1.6' fill='${c1}'/>`);
    case "ikat": return svgUrl(`<path d='M20 4 L34 20 L20 36 L6 20 Z' fill='none' stroke='${c1}' stroke-width='2' stroke-dasharray='4 2'/><path d='M20 12 L26 20 L20 28 L14 20 Z' fill='${c2}' opacity='.6'/>`);
    case "kasavu": return svgUrl(`<rect y='26' width='40' height='6' fill='${c1}'/><rect y='34' width='40' height='2' fill='${c1}'/>`);
    case "zari": return svgUrl(`<path d='M0 30 L10 14 L20 30 L30 14 L40 30' fill='none' stroke='${c1}' stroke-width='1.6'/><circle cx='10' cy='10' r='1.6' fill='${c1}'/><circle cx='30' cy='10' r='1.6' fill='${c1}'/>`);
    case "jaali": return svgUrl(`<circle cx='20' cy='20' r='12' fill='none' stroke='${c1}' stroke-width='1.4'/><circle cx='0' cy='0' r='12' fill='none' stroke='${c1}' stroke-width='1.4'/><circle cx='40' cy='0' r='12' fill='none' stroke='${c1}' stroke-width='1.4'/><circle cx='0' cy='40' r='12' fill='none' stroke='${c1}' stroke-width='1.4'/><circle cx='40' cy='40' r='12' fill='none' stroke='${c1}' stroke-width='1.4'/>`);
    case "kolam": return svgUrl(`<circle cx='10' cy='10' r='1.6' fill='${c2}'/><circle cx='30' cy='30' r='1.6' fill='${c2}'/><path d='M10 10 Q20 0 30 10 Q40 20 30 30 Q20 40 10 30 Q0 20 10 10Z' fill='none' stroke='${c1}' stroke-width='1.3'/>`);
    case "stripes": return svgUrl(`<rect width='40' height='5' fill='${c1}'/><rect y='14' width='40' height='2' fill='${c2}'/><rect y='22' width='40' height='5' fill='${c1}' opacity='.6'/>`);
    case "gamosa": return svgUrl(`<rect y='4' width='40' height='3' fill='${c2}'/><path d='M4 20 l6 -6 l6 6 l-6 6z M24 20 l6 -6 l6 6 l-6 6z' fill='${c1}'/>`);
    case "waves": return svgUrl(`<path d='M0 20 Q10 10 20 20 T40 20' fill='none' stroke='${c1}' stroke-width='1.5'/><path d='M0 34 Q10 24 20 34 T40 34' fill='none' stroke='${c2}' stroke-width='1' opacity='.7'/>`);
    case "zigzag": return svgUrl(`<path d='M0 12 L10 4 L20 12 L30 4 L40 12 M0 28 L10 20 L20 28 L30 20 L40 28' fill='none' stroke='${c1}' stroke-width='1.6'/><circle cx='20' cy='36' r='1.6' fill='${c2}'/>`);
    case "phulkari": return svgUrl(`<path d='M20 6 L23 17 L34 20 L23 23 L20 34 L17 23 L6 20 L17 17Z' fill='${c1}'/><path d='M20 13 L21.5 18.5 L27 20 L21.5 21.5 L20 27 L18.5 21.5 L13 20 L18.5 18.5Z' fill='${c2}'/>`);
    case "tiles": return svgUrl(`<rect x='1' y='1' width='38' height='38' fill='none' stroke='${c1}' stroke-width='1'/><path d='M20 6 Q28 20 20 34 Q12 20 20 6Z M6 20 Q20 28 34 20 Q20 12 6 20Z' fill='none' stroke='${c1}' stroke-width='1.2'/>`);
    case "lotus": return svgUrl(`<path d='M20 30 Q12 22 20 10 Q28 22 20 30Z M20 30 Q8 28 6 18 Q16 20 20 30Z M20 30 Q32 28 34 18 Q24 20 20 30Z' fill='none' stroke='${c1}' stroke-width='1.3'/>`);
    case "naga": return svgUrl(`<rect width='40' height='8' fill='${c1}'/><rect y='10' width='40' height='2' fill='${c2}'/><rect y='26' width='40' height='3' fill='${c1}' opacity='.7'/>`);
    case "flags": return svgUrl(`<path d='M0 8 Q20 14 40 8' fill='none' stroke='${c2}' stroke-width='1'/><rect x='4' y='10' width='6' height='8' fill='${c1}'/><rect x='17' y='12' width='6' height='8' fill='${c2}' opacity='.8'/><rect x='30' y='10' width='6' height='8' fill='${c1}' opacity='.7'/>`);
    case "kullu": return svgUrl(`<rect y='16' width='40' height='8' fill='${c1}' opacity='.5'/><path d='M0 20 L5 16 L10 20 L15 16 L20 20 L25 16 L30 20 L35 16 L40 20' fill='none' stroke='${c2}' stroke-width='1.4'/>`);
    case "temple": return svgUrl(`<path d='M0 32 L10 16 L20 32 Z M20 32 L30 16 L40 32 Z' fill='${c1}' opacity='.75'/><rect y='34' width='40' height='2' fill='${c2}'/>`);
    case "grid": return svgUrl(`<rect x='2' y='2' width='16' height='16' fill='none' stroke='${c1}' stroke-width='1'/><rect x='22' y='22' width='16' height='16' fill='${c1}' opacity='.25'/>`);
    default: return svgUrl(`<circle cx='10' cy='10' r='1.8' fill='${c1}'/><circle cx='30' cy='30' r='1.8' fill='${c1}'/><circle cx='30' cy='10' r='1' fill='${c2}'/>`);
  }
}

/* ------------------------------------------------------------- resolvers */
export function stateTheme(slug) {
  const [name, primary, secondary, accent, pattern, motif] = STATE_THEMES[slug] || FALLBACK;
  return { name, primary, secondary, accent, pattern, motif, deep: shift(primary, 0, -2, -12), soft: shift(secondary, 0, -10, 28) };
}

function shift(hex, dh, ds, dl) {
  const [h, s, l] = hexToHsl(hex);
  return hsl(h + dh, s + ds, l + dl);
}

// Neutral, decorative scenes only — a district shows a specific landmark scene (beach, falls…)
// only when it actually has that verified destination.
const SCENES = ["garden", "hill", "temple", "dome", "fort"];
const PATTERNS = ["bandhani", "ikat", "kasavu", "zari", "jaali", "kolam", "stripes", "waves", "zigzag", "phulkari", "tiles", "lotus", "temple", "dots"];

/* Every district: its state's theme, shifted to a unique hue/lightness, with its own pattern and scene. */
export function districtTheme(stateSlug, districtSlug, preferMotif) {
  const st = stateTheme(stateSlug);
  const h = hashOf(districtSlug);
  const dh = (h % 37) - 18, dl = ((h >>> 5) % 13) - 6;
  return {
    ...st,
    name: `${st.name} · ${PATTERNS[(h >>> 3) % PATTERNS.length]} variation`,
    primary: shift(st.primary, dh, 0, dl),
    secondary: shift(st.secondary, dh / 2, 0, 0),
    accent: shift(st.accent, -dh, 0, 0),
    deep: shift(st.primary, dh, -4, Math.max(dl - 12, -14)),
    pattern: (h >>> 2) % 3 === 0 ? st.pattern : PATTERNS[(h >>> 3) % PATTERNS.length],
    motif: preferMotif || ((h >>> 7) % 4 === 0 ? st.motif : SCENES[(h >>> 7) % SCENES.length]),
  };
}

/* CSS custom properties for a theme scope */
export function themeVars(t) {
  return {
    "--t1": t.primary, "--t2": t.secondary, "--t3": t.accent, "--t-deep": t.deep, "--t-soft": t.soft || t.secondary,
    "--t-pattern": patternUrl(t.pattern, t.secondary, t.accent),
    "--t-pattern-dark": patternUrl(t.pattern, "rgba(255,255,255,.18)", "rgba(255,255,255,.1)"),
    "--d-accent": t.primary,
  };
}

/* Gradient colours for scene art in this theme */
export const sceneColors = (t) => [t.secondary, t.deep];
