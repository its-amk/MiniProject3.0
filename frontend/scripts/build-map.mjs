// Builds a detailed, pre-projected SVG map of India:
//  - every state/UT at high detail (sharp at 4K)
//  - district boundaries for Karnataka, Tamil Nadu and Jharkhand (Mysuru, Salem, Dhanbad marked)
//  - major rivers (Natural Earth, public domain), lat/long graticule, Tropic of Cancer
//  - the three places at their real coordinates
import fs from "node:fs";
import { feature, mesh } from "topojson-client";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { geoMercator, geoPath, geoGraticule } from "d3-geo";

const here = new URL(".", import.meta.url).pathname;
const [src, out] = process.argv.slice(2);
const r1 = (s) => s.replace(/(\d+\.\d)\d+/g, "$1");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let topo = JSON.parse(fs.readFileSync(src, "utf8"));
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.82));          // keep ~4x more detail than before
const fc = feature(topo, topo.objects.states);
const W = 1000, H = 1100;
const proj = geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], fc);
const path = geoPath(proj);

const states = {};
for (const f of fc.features) {
  const [cx, cy] = path.centroid(f);
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  states[slug(f.properties.st_nm)] = { d: r1(path(f)), c: [+cx.toFixed(1), +cy.toFixed(1)], area: Math.round((x1 - x0) * (y1 - y0)), b: [x0, y0, x1, y1].map((n) => +n.toFixed(1)) };
}
const MARKERS = { lakshadweep: [72.64, 10.57], chandigarh: [76.78, 30.73], delhi: [77.21, 28.61], puducherry: [79.81, 11.94],
  "dadra-and-nagar-haveli-and-daman-and-diu": [72.95, 20.35], goa: [74.0, 15.35], sikkim: [88.5, 27.5] };
for (const [k, ll] of Object.entries(MARKERS)) if (states[k]) states[k].m = proj(ll).map((n) => +n.toFixed(1));
const outline = r1(path(mesh(topo, topo.objects.states, (a, b) => a === b)));
const inner = r1(path(mesh(topo, topo.objects.states, (a, b) => a !== b)));

// districts of the three states
const DIST = { karnataka: ["karnataka.json", "Mysuru"], "tamil-nadu": ["tamilnadu.json", "Salem"], jharkhand: ["jharkhand.json", "Dhanbad"] };
const districts = {};
for (const [st, [file, hl]] of Object.entries(DIST)) {
  let t = JSON.parse(fs.readFileSync(here + file, "utf8"));
  t = presimplify(t); t = simplify(t, quantile(t, 0.7));
  const o = Object.keys(t.objects)[0];
  const dfc = feature(t, t.objects[o]);
  districts[st] = {
    mesh: r1(path(mesh(t, t.objects[o], (a, b) => a !== b))),
    hl: dfc.features.filter((f) => f.properties.district === hl).map((f) => ({ name: hl, d: r1(path(f)), c: path.centroid(f).map((n) => +n.toFixed(1)) }))[0],
    names: dfc.features.map((f) => ({ n: f.properties.district, c: path.centroid(f).map((n) => +n.toFixed(1)) })),
  };
}

// rivers
const MAJOR = new Set(["Ganges", "Brahmaputra", "Yamuna", "Godävari", "Krishna", "Narmada", "Cauvery", "Mahäna Nadï", "Tapi", "Chambal", "Ghäghara", "Son", "Tungabhadra", "Indus", "Sutlej", "Gandak", "Bhima", "Penner", "Kolidam", "Betwa", "Wainganga", "Indravati", "Chenab", "Beas", "Jhelum", "Tista", "Mahi", "Banas", "Palar", "Brahmani", "Dihang", "Luhit", "Sankh"]);
const NICE = { "Ganges": "Ganga", "Godävari": "Godavari", "Mahäna Nadï": "Mahanadi", "Ghäghara": "Ghaghara", "Kolidam": "Kollidam" };
const rv = JSON.parse(fs.readFileSync(here + "rivers_india.geojson", "utf8"));
const rivers = rv.features.filter((f) => MAJOR.has(f.properties.name) && f.properties.scalerank <= 8)
  .map((f) => ({ n: NICE[f.properties.name] || f.properties.name, r: f.properties.scalerank, d: r1(path(f)) })).filter((r) => r.d);

// one readable label per major river: midpoint of its longest stretch, angle kept upright
const LABEL = ["Ganga", "Brahmaputra", "Yamuna", "Godavari", "Krishna", "Narmada", "Cauvery", "Mahanadi", "Tapi", "Chambal", "Son"];
const riverLabels = [];
for (const name of LABEL) {
  let best = null;
  for (const f of rv.features) {
    if ((NICE[f.properties.name] || f.properties.name) !== name) continue;
    const lines = f.geometry.type === "MultiLineString" ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const l of lines) { const pts = l.map((c) => proj(c)); if (!best || pts.length > best.length) best = pts; }
  }
  if (!best || best.length < 6) continue;
  const i = Math.floor(best.length * 0.5), a = best[Math.max(0, i - 3)], b = best[Math.min(best.length - 1, i + 3)];
  let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
  riverLabels.push({ n: name, x: +best[i][0].toFixed(1), y: +best[i][1].toFixed(1), a: +ang.toFixed(1) });
}
const grat = r1(path(geoGraticule().step([5, 5]).extent([[60, 0], [105, 40]])()));
const tropic = r1(path({ type: "LineString", coordinates: [[60, 23.44], [100, 23.44]] }));
const cities = { mysuru: [76.64, 12.3], salem: [78.15, 11.66], dhanbad: [86.43, 23.8] };
for (const k in cities) cities[k] = proj(cities[k]).map((n) => +n.toFixed(1));
const seas = { "Arabian Sea": proj([69.5, 16]), "Bay of Bengal": proj([88.5, 15.5]), "Indian Ocean": proj([80.5, 7.2]) };
for (const k in seas) seas[k] = seas[k].map((n) => +n.toFixed(1));

fs.writeFileSync(out, JSON.stringify({ w: W, h: H, states, outline, inner, districts, rivers, riverLabels, grat, tropic, cities, seas }));
console.log("states", Object.keys(states).length, "rivers", rivers.length, "bytes", fs.statSync(out).size);
