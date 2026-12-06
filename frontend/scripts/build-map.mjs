// Turns the India TopoJSON into small, pre-projected SVG paths (one per state/UT).
import fs from "node:fs";
import { feature, mesh } from "topojson-client";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { geoMercator, geoPath } from "d3-geo";

const [src, out] = process.argv.slice(2);
let topo = JSON.parse(fs.readFileSync(src, "utf8"));
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.3));        // keep ~12% of detail
const fc = feature(topo, topo.objects.states);
const W = 1000, H = 1100;
const proj = geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], fc);
const path = geoPath(proj);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const states = {};
for (const f of fc.features) {
  const d = path(f).replace(/(\d+\.\d{1})\d+/g, "$1");
  const [cx, cy] = path.centroid(f);
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  states[slug(f.properties.st_nm)] = { d, c: [+cx.toFixed(1), +cy.toFixed(1)], area: Math.round((x1 - x0) * (y1 - y0)) };
}
// tiny UTs/states get a tappable marker at their real location (lon, lat)
const MARKERS = { lakshadweep: [72.64, 10.57], chandigarh: [76.78, 30.73], delhi: [77.21, 28.61], puducherry: [79.81, 11.94],
  "dadra-and-nagar-haveli-and-daman-and-diu": [72.95, 20.35], goa: [74.0, 15.35], sikkim: [88.5, 27.5] };
for (const [k, ll] of Object.entries(MARKERS)) if (states[k]) states[k].m = proj(ll).map((n) => +n.toFixed(1));
const outline = path(mesh(topo, topo.objects.states, (a, b) => a === b)).replace(/(\d+\.\d{1})\d+/g, "$1");
fs.writeFileSync(out, JSON.stringify({ w: W, h: H, states, outline }));
console.log("states", Object.keys(states).length, "bytes", fs.statSync(out).size);
