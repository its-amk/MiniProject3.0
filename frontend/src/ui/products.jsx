/* Official "One District One Product" (ODOP) entries — the livelihood backbone of every district.
   Source: ODOP Product List v32, DPIIT (19 Aug 2025). Nothing here is invented: product names and
   categories are exactly as listed; "typical roles" are general sector guidance, never job listings. */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Art from "./Art";
import { Chips, Icon, Reveal, ease } from "./kit";
import { sceneColors } from "../themes";

export const ODOP = {
  name: "ODOP Product List v32 — DPIIT, Ministry of Commerce & Industry (19 Aug 2025)",
  url: "https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf",
};

export const KINDS = {
  craft: { label: "Craft & handloom", short: "Craft", hue: "#b4532a",
    roles: ["Master artisan", "Apprentice / learner", "Product designer", "Quality checker", "Craft retail & e-commerce"] },
  textile: { label: "Textiles", short: "Textile", hue: "#6b3fa0",
    roles: ["Weaver / machine operator", "Dyeing & printing", "Tailoring & finishing", "Merchandiser", "Export documentation"] },
  agrifood: { label: "Agri & food", short: "Agri-food", hue: "#2f7d3b",
    roles: ["Grower / FPO member", "Processing & packaging", "Food-safety & grading", "Cold chain & logistics", "Agri-marketing"] },
  marine: { label: "Marine & fisheries", short: "Marine", hue: "#1f6f8b",
    roles: ["Fisher", "Processing & freezing", "Net making & boat repair", "Seafood export"] },
  industry: { label: "Industry & manufacturing", short: "Industry", hue: "#4a5568",
    roles: ["Machine operator", "ITI trades technician", "Quality control", "Supply chain & stores"] },
  tourism: { label: "Tourism", short: "Tourism", hue: "#b7791f",
    roles: ["Licensed guide", "Homestay host", "Hospitality staff", "Travel desk & transport"] },
};

const RULES = [
  [/blue pottery/i, "bluepottery"], [/kasavu/i, "kasavu"], [/zari|zardozi/i, "zardozi"],
  [/chikan|embroider|kantha|kasheeda|soof|applique|phulkari|sujani|patch/i, "chikan"],
  [/silk/i, "silk"],
  [/saree|sari|patola|ikat|ikkat|paithani|handloom|weav|shawl|durr|carpet|dari|towel|jamdani|tangail|baluchari|doria|chanderi|mekhla|risa|phanek|phee|textile|garment|hosiery|apparel|jacket|bedsheet|woollen|cotton|yarn|cloth/i, "loom"],
  [/pottery|terracotta|clay|ceramic|tile/i, "pottery"],
  [/bamboo|cane|sabai|moonj|grass|sital|mat\b|madur|jute|fibre|fiber|banana fib|coir|sal leaf|wheat stalk/i, "bamboo"],
  [/brass|copper|metal|bell|ghungroo|dokra|bidri|silver|filigree|utensil|steel|zinc|iron/i, "metal"],
  [/jewel|gem|thewa|bead|agate|bindi/i, "anklet"],
  [/toy|lacquer/i, "toys"],
  [/wood|carv|furniture|mask|flute|stone craft|marble|stone|horn|musical|veena|dholak|inlay/i, "carving"],
  [/paint|patachitra|pithora|warli|aipan|cheriyal|kalamkari|print|batik|bagh|block|paper/i, "painting"],
];
const KIND_MOTIF = { agrifood: "garden", marine: "beach", tourism: "temple", industry: "gallery", textile: "loom", craft: "carving" };

export function productMotif(p) {
  for (const [re, m] of RULES) if (re.test(p.name)) return m;
  return KIND_MOTIF[p.kind] || "garden";
}

const BASIS = { parent: "From parent district", state: "State-level listing" };

export function ProductCard({ p, th, i = 0, showRegion }) {
  const k = KINDS[p.kind] || KINDS.industry;
  return (
    <motion.article className="odop-card" style={{ "--k": k.hue }}
      initial={{ opacity: 0, y: 40, rotateX: -12 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.9, ease, delay: Math.min(i, 8) * 0.07 }} whileHover={{ y: -8 }}>
      <div className="odop-art"><Art motif={productMotif(p)} colors={th ? sceneColors(th) : undefined} /><span className="odop-kind">{k.short}</span></div>
      <div className="odop-body">
        {showRegion && p.region && <Link to={`/regions/${p.region.slug}`} className="odop-region">{p.region.name} <Icon name="arrow" size={13} /></Link>}
        <h4>{p.name}</h4>
        <div className="odop-meta"><span>{p.category}</span>{p.basis !== "direct" && <span className="odop-basis" title={p.basis_note}>{BASIS[p.basis]}</span>}</div>
      </div>
    </motion.article>
  );
}

/* District page chapter body */
export function Livelihood({ products, g, th, stateSlug }) {
  const lead = products.find((p) => p.kind === "craft") || products[0];
  const kinds = [...new Set(products.map((p) => p.kind))];
  const note = products.find((p) => p.basis !== "direct")?.basis_note;
  return (
    <div className="livelihood">
      {lead && (
        <Reveal className="odop-lead">
          <motion.div className="odop-lead-art" initial={{ scale: 1.15 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease }}>
            <Art motif={productMotif(lead)} colors={sceneColors(th)} />
          </motion.div>
          <div className="odop-lead-copy">
            <span className="odop-seal"><b>ODOP</b><small>One District<br />One Product</small></span>
            <span className="eyebrow">{g.name} is known for</span>
            <h3>{lead.name}</h3>
            <p className="muted">Identified by the Government of India as the product that can drive jobs and enterprise in {g.name}.
              {lead.kind === "craft" ? " A living craft — learners, artisans and buyers keep it going." : ""}</p>
            <div className="row" style={{ marginTop: "1rem" }}>
              <Link className="btn sm" to={`/training?state=${stateSlug || ""}`}>Find training <Icon name="arrow" size={15} /></Link>
              <Link className="btn ghost sm" to="/register?role=artisan">I work in this</Link>
            </div>
          </div>
        </Reveal>
      )}
      {products.length > 1 && <div className="odop-grid">{products.map((p, i) => <ProductCard key={p.id} p={p} th={th} i={i} />)}</div>}
      <Reveal className="odop-roles">
        <div><span className="eyebrow">Livelihoods it supports</span>
          <p className="small muted" style={{ marginTop: ".4rem" }}>Kinds of work these sectors typically create — general guidance, not job listings.</p></div>
        <div className="odop-role-groups">
          {kinds.map((kk) => (
            <div key={kk} className="odop-role-group" style={{ "--k": KINDS[kk]?.hue }}>
              <b>{KINDS[kk]?.label}</b>
              <div className="row">{KINDS[kk]?.roles.map((r, i) => (
                <motion.span key={r} className="odop-role" initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05, duration: 0.4 }}>{r}</motion.span>
              ))}</div>
            </div>
          ))}
        </div>
      </Reveal>
      {note && <p className="small muted odop-note"><Icon name="info" size={14} /> {note}.</p>}
      <p className="small muted odop-src">Source: <a className="link" href={ODOP.url} target="_blank" rel="noreferrer">{ODOP.name} ↗</a></p>
    </div>
  );
}

/* State page: every district's product, filterable */
export function StateProducts({ products, th }) {
  const [kind, setKind] = useState("");
  const counts = useMemo(() => products.reduce((a, p) => ({ ...a, [p.kind]: (a[p.kind] || 0) + 1 }), {}), [products]);
  const list = kind ? products.filter((p) => p.kind === kind) : products;
  const opts = [{ value: "", label: `All ${products.length}` }, ...Object.keys(KINDS).filter((k) => counts[k]).map((k) => ({ value: k, label: `${KINDS[k].short} ${counts[k]}` }))];
  return (
    <div>
      <div className="odop-bar">
        {Object.keys(KINDS).filter((k) => counts[k]).map((k) => (
          <motion.i key={k} style={{ background: KINDS[k].hue }} initial={{ flexGrow: 0 }} whileInView={{ flexGrow: counts[k] }} viewport={{ once: true }} transition={{ duration: 1.2, ease }} title={`${KINDS[k].label}: ${counts[k]}`} />
        ))}
      </div>
      <div style={{ margin: "1.2rem 0" }}><Chips layoutId="odopk" value={kind} onChange={setKind} options={opts} /></div>
      <motion.div layout className="odop-grid dense">
        <AnimatePresence mode="popLayout">
          {list.map((p, i) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.35, delay: Math.min(i * 0.015, 0.4) }}>
              <ProductCard p={p} th={th} showRegion />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      <p className="small muted" style={{ marginTop: "1rem" }}>Source: <a className="link" href={ODOP.url} target="_blank" rel="noreferrer">{ODOP.name} ↗</a></p>
    </div>
  );
}
