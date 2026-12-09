import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useApi } from "../hooks";
import { RegionArt } from "../ui/Art";
import Journey from "../ui/Journey";
import HeroScenes from "../ui/HeroScenes";
import { DestCard, OppCard, SkillCard } from "../ui/cards";
import { Counter, Icon, Reveal, SkeletonGrid, Stagger, ease, item } from "../ui/kit";
import { Dust, Magnetic, SplitText, useMouseParallax } from "../ui/motion";
import { useI18n } from "../i18n";
import { ProductCard } from "../ui/products";
import { Greeting, HeroDancers, Kolam, Mandala, Petals, Toran } from "../ui/indian";
import { districtTheme, sceneColors, themeVars } from "../themes";

export const PLACE_ORDER = ["mysuru", "salem", "dhanbad"];
export const byPlaceOrder = (a, b) => PLACE_ORDER.indexOf(a.slug) - PLACE_ORDER.indexOf(b.slug);

const FLOW = [
  ["Discover", "Explore the crafts, heritage and official products of Mysuru, Salem and Dhanbad — each with its source and verification status."],
  ["Learn", "Apply for training programmes and apprenticeships, and track every step from your dashboard."],
  ["Experience", "Pair palaces, hills, forts and dams with the crafts made around them."],
  ["Work", "Browse craft and tourism jobs and get matched by transparent rules."],
];

const PLACE_MOTIF = { mysuru: "palace", salem: "hill", dhanbad: "dam" };

function SectionHead({ eyebrow, title, text, link, linkLabel }) {
  return (
    <div className="section-head">
      <div>
        <Reveal><span className="eyebrow">{eyebrow}</span></Reveal>
        <h2 style={{ marginTop: ".7rem" }}><SplitText text={title} inView /></h2>
        {text && <Reveal delay={0.1}><p>{text}</p></Reveal>}
      </div>
      {link && <Reveal delay={0.1}><Link className="link" to={link}>{linkLabel} <Icon name="arrow" size={16} /></Link></Reveal>}
    </div>
  );
}

const SPOT_MS = 7000;
/* Cinematic, auto-cycling spotlight: one place at a time with its state's voice. */
function PlaceSpotlight({ places, states, dest, skills }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = places.length;
  useEffect(() => {
    if (!n || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), SPOT_MS);
    return () => clearTimeout(t);
  }, [i, n, paused]);
  if (!n) return <div className="skeleton" style={{ height: 520 }} />;
  const p = places[i];
  const st = states.find((s) => s.slug === p.state_slug);
  const th = districtTheme(p.state_slug, p.slug, PLACE_MOTIF[p.slug]);
  const pd = dest.filter((d) => d.region?.slug === p.slug);
  const ps = skills.filter((s) => s.region?.slug === p.slug);
  const go = (d) => setI((x) => (x + d + n) % n);
  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="sspot themed" style={themeVars(th)}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={p.slug} className="sspot-art" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 1.2, ease }}>
            <RegionArt slug={p.slug} motif={pd[0]?.motif || PLACE_MOTIF[p.slug]} colors={sceneColors(th)} />
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.div key={p.slug} className="sspot-body" initial="h" animate="s" exit="x"
            variants={{ s: { transition: { staggerChildren: 0.08 } }, x: { opacity: 0, y: -12, transition: { duration: 0.3 } } }}>
            <motion.div className="row" variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0 } }}>
              <span className="badge cinema-badge">{p.state}</span>
              {p.lead_product && <span className="badge cinema-badge theme-chip"><i style={{ background: th.secondary }} />Known for {p.lead_product}</span>}
            </motion.div>
            <motion.h3 variants={{ h: { opacity: 0, y: 40 }, s: { opacity: 1, y: 0, transition: { duration: 0.9, ease } } }}>{p.name}</motion.h3>
            {st?.quote && <motion.blockquote className="sspot-quote" variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0 } }}>
              <span dir="auto" lang="und">“{st.quote.text}”</span><small>{st.quote.en} — {st.language}</small>
            </motion.blockquote>}
            <motion.p variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 0.9, y: 0 } }}>
              {p.tagline}
              {pd.length > 0 && <><br />Visit: {pd.slice(0, 3).map((d) => d.name).join(" · ")}</>}
              {ps.length > 0 && <><br />Crafts: {ps.slice(0, 3).map((x) => x.name).join(" · ")}</>}
            </motion.p>
            <motion.div className="sspot-facts" variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0 } }}>
              <div><b>{p.counts?.skills || 0}</b><span>crafts</span></div>
              <div><b>{p.counts?.destinations || 0}</b><span>heritage places</span></div>
              <div><b>{(p.counts?.trainings || 0) + (p.counts?.jobs || 0)}</b><span>opportunities</span></div>
            </motion.div>
            <motion.div className="row" variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0 } }}>
              <Magnetic><Link to={`/regions/${p.slug}`} className="btn gold">Explore {p.name} <Icon name="arrow" size={16} /></Link></Magnetic>
              <Link to={`/skills?region=${p.slug}&state=${p.state_slug}`} className="btn light">Crafts of {p.name}</Link>
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div className="sspot-ctrl">
          <span className="sspot-count">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <button onClick={() => go(-1)} aria-label="Previous place"><Icon name="back" /></button>
          <button onClick={() => go(1)} aria-label="Next place"><Icon name="arrow" /></button>
        </div>
        <motion.div key={p.slug + (paused ? "p" : "")} className="sspot-bar" initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0 : 1 }} transition={{ duration: paused ? 0.2 : SPOT_MS / 1000, ease: "linear" }} />
      </div>
      <div className="sspot-thumbs">
        {places.map((x, k) => <button key={x.slug} className={k === i ? "on" : ""} onClick={() => setI(k)}>{x.name}</button>)}
      </div>
    </div>
  );
}

/* Three tall themed cards — the front doors to the three places. */
export function PlaceDoors({ places, dest }) {
  return (
    <div className="place-doors">
      {places.map((p, i) => {
        const th = districtTheme(p.state_slug, p.slug, PLACE_MOTIF[p.slug]);
        const d = dest.find((x) => x.region?.slug === p.slug);
        return (
          <motion.div key={p.slug} initial={{ opacity: 0, y: 60, rotateX: -14 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 1, ease, delay: i * 0.12 }}>
            <Link to={`/regions/${p.slug}`} className="place-door themed" style={themeVars(th)}>
              <RegionArt slug={p.slug} motif={d?.motif || PLACE_MOTIF[p.slug]} colors={sceneColors(th)} />
              <span className="theme-band" />
              <div className="pd-body">
                <span className="pd-num">0{i + 1}</span>
                <div className="pd-state">{p.state}</div>
                <h3>{p.name}</h3>
                <p>{p.tagline}</p>
                <div className="pd-meta"><span>{p.counts?.skills || 0} crafts</span><span>{p.counts?.destinations || 0} places</span>{p.lead_product && <span>{p.lead_product}</span>}</div>
                <span className="pd-cta">Enter {p.name} <Icon name="arrow" size={16} /></span>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function Home() {
  const stats = useApi("/stats/public");
  const states = useApi("/states");
  const regions = useApi("/regions?counts=1");
  const allSkills = useApi("/skills?size=60");
  const dest = useApi("/destinations?size=60");
  const skills = useApi("/skills?status=verified&size=6");
  const trainings = useApi("/trainings?size=3&open=1");
  const jobs = useApi("/jobs?size=3&open=1");
  const products = useApi("/products");
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const { scrollY } = useScroll();
  const artY = useTransform(scrollY, [0, 700], [0, 90]);
  const [mx, my] = useMouseParallax(22);
  const { lang, t } = useI18n();

  const st = stats.data || {};
  const places = useMemo(() => [...(regions.data?.items || [])].sort(byPlaceOrder), [regions.data]);
  const destItems = dest.data?.items || [];
  const skillNames = (allSkills.data?.items || []).map((s) => s.name);

  return (
    <>
      <section className="hero">
        <HeroDancers />
        <Mandala />
        <Toran />
        <Petals />
        <div className="container hero-grid">
          <div>
            <motion.span className="eyebrow" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease }}>
              Mysuru · Salem · Dhanbad
            </motion.span>
            <Greeting />
            {lang === "en" ? (
              <h1 style={{ marginTop: "1.1rem" }}>
                <SplitText text="Discover traditional skills." delay={0.15} style={{ display: "block" }} />
                <span style={{ display: "block" }}>
                  <SplitText text="Learn" delay={0.45} className="hero-em" /> <SplitText text="from the masters." delay={0.5} />
                </span>
                <SplitText text="Build your future." delay={0.7} style={{ display: "block" }} />
              </h1>
            ) : (
              <h1 key={lang} dir="auto" className="hero-i18n" style={{ marginTop: "1.1rem" }}>
                <SplitText text={t("hero1")} delay={0.15} style={{ display: "block" }} />
                <SplitText text={t("hero2")} delay={0.4} className="hero-em" style={{ display: "block" }} />
                <SplitText text={t("hero3")} delay={0.65} style={{ display: "block" }} />
              </h1>
            )}
            <motion.p className="hero-lead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 0.9 }}>
              Three places, three living traditions — the silk and palaces of Mysuru, the handlooms and silver of Salem, the terracotta and dams of Dhanbad. Learn a craft, explore its heritage and find work that keeps it alive.
            </motion.p>
            <motion.form className="searchbar" onSubmit={(e) => { e.preventDefault(); nav(`/skills?q=${encodeURIComponent(q)}`); }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 1 }}>
              <Icon name="search" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a craft — silk, inlay, terracotta…" aria-label="Search skills" />
              <button className="btn sm">Search</button>
            </motion.form>
            <motion.div className="row" style={{ marginTop: "1.2rem" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.8 }}>
              <Magnetic><Link className="btn" to="/places">{t("exploreIndia")} <Icon name="arrow" size={16} /></Link></Magnetic>
              <Magnetic><Link className="btn ghost" to="/skills">{t("exploreSkills")}</Link></Magnetic>
            </motion.div>
          </div>
          <motion.div style={{ y: artY, position: "relative" }} initial={{ opacity: 0, scale: 0.92, y: 40, rotate: 2 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            transition={{ duration: 1.4, ease, delay: 0.25 }}>
            <HeroScenes mx={mx} my={my} />
            <motion.div className="hero-chip" style={{ left: "-6%", top: "18%" }} animate={{ y: [0, -12, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
              <span className="badge verified"><i />GI</span><div><b>{st.verified_skills || 0} verified crafts</b><span className="muted">checked against official sources</span></div>
            </motion.div>
            <motion.div className="hero-chip" style={{ right: "-4%", bottom: "16%" }} animate={{ y: [0, 12, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}>
              <Icon name="map" size={22} style={{ color: "var(--teal)" }} /><div><b>{st.destinations || 0} heritage places</b><span className="muted">across 3 districts</span></div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((k) => <span key={k}>{(skillNames.length ? skillNames : ["Mysore Silk Weaving", "Mysore Rosewood Inlay", "Salem Venpattu"]).map((w) => <span key={w + k}>{w}</span>)}</span>)}
        </div>
      </div>
      <div className="marquee rev" aria-hidden="true" style={{ borderTop: 0 }}>
        <div className="marquee-track">
          {[0, 1].map((k) => <span key={k}>{destItems.map((d) => <span key={d.id + "-" + k}>{d.name} · {d.region?.name}</span>)}</span>)}
        </div>
      </div>

      {/* Big numbers */}
      <section className="container section" style={{ paddingBottom: "2rem" }}>
        <Stagger className="grid g4" gap={0.1}>
          {[[st.districts, "Places to explore"], [st.skills, "Traditional crafts"], [st.destinations, "Heritage places"], [st.opportunities, "Training & job openings"]].map(([n, l]) => (
            <motion.div key={l} className="big-stat" variants={item}><b><Counter to={n || 0} /></b><span>{l}</span></motion.div>
          ))}
        </Stagger>
      </section>

      <Kolam />

      {/* Three doors */}
      <section className="section container" style={{ paddingTop: "1.5rem" }}>
        <SectionHead eyebrow="The three places" title="Mysuru. Salem. Dhanbad." text="Each place has its own theme, its own crafts and its own heritage. Step through a door." link="/places" linkLabel="About the places" />
        {regions.loading ? <SkeletonGrid n={3} h={460} /> : <PlaceDoors places={places} dest={destItems} />}
      </section>

      <Kolam />

      {/* Map */}
      <section className="section container" style={{ paddingTop: "1rem" }}>
        <SectionHead key={lang} eyebrow="On the map of India" title={t("pickState")} text="Karnataka, Tamil Nadu and Jharkhand light up — tap a pin to fly there, or let the plane choose." />
        <div className="map-stage">{states.loading || regions.loading ? <div className="skeleton" style={{ height: 460 }} /> : <Journey states={states.data?.items || []} places={places} />}</div>
      </section>

      {/* Spotlight */}
      <section className="section container" style={{ paddingTop: "1rem" }}>
        <SectionHead eyebrow="Place spotlight" title="One place, centre stage" text="Its voice, its landmarks, its crafts — one place at a time." />
        <PlaceSpotlight places={places} states={states.data?.items || []} dest={destItems} skills={allSkills.data?.items || []} />
      </section>

      <Kolam />

      {/* ODOP */}
      <section className="section container" style={{ paddingTop: "1rem" }}>
        <SectionHead eyebrow="One District · One Product" title="What each place makes" text="The products the Government of India has identified to drive jobs in each district (ODOP list v32, DPIIT)." />
        {products.loading ? <SkeletonGrid n={4} cls="g4" h={300} /> : <div className="odop-grid">{(products.data?.items || []).map((p, i) => <ProductCard key={p.id} p={p} i={i} showRegion />)}</div>}
      </section>

      <section className="section" style={{ background: "linear-gradient(180deg, transparent, var(--ivory-2) 30%, var(--ivory-2) 70%, transparent)" }}>
        <div className="container">
          <SectionHead eyebrow="Traditional skills" title="Crafts with provenance" text="Only crafts confirmed in the GI Registry or official sources are marked verified. Candidates stay clearly labelled." link="/skills" linkLabel="Full catalogue" />
          {skills.loading ? <SkeletonGrid n={6} /> : <Stagger className="grid g3">{skills.data?.items.map((s) => <SkillCard key={s.id} s={s} />)}</Stagger>}
        </div>
      </section>

      <section className="band section">
        <Petals n={7} />
        <div className="container" style={{ position: "relative" }}>
          <div className="section-head"><div><Reveal><span className="eyebrow">How it works</span></Reveal>
            <h2 style={{ marginTop: ".7rem" }}><SplitText text="Discover → Learn → Experience → Work" inView /></h2></div></div>
          <Stagger className="flow flow-4">
            {FLOW.map(([title, d], i) => (
              <motion.div key={title} className="flow-step" variants={item} whileHover={{ y: -6 }}>
                <div className="n">0{i + 1}</div><h3>{title}</h3><p className="muted small">{d}</p>
              </motion.div>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="section container">
        <SectionHead eyebrow="Tourism & cultural heritage" title="Places that hold the story" link="/tourism" linkLabel="All destinations" />
        {dest.loading ? <SkeletonGrid n={4} cls="g4" /> : <Stagger className="grid g4">{destItems.slice(0, 8).map((d) => <DestCard key={d.id} d={d} tall />)}</Stagger>}
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="grid g2" style={{ alignItems: "start" }}>
          <div>
            <div className="section-head" style={{ marginBottom: "1.5rem" }}><div><Reveal><span className="eyebrow">Training</span></Reveal><h2 style={{ marginTop: ".7rem", fontSize: "2rem" }}><SplitText text="Learn from a master" inView /></h2></div><Link className="link" to="/training">View all <Icon name="arrow" size={16} /></Link></div>
            {trainings.loading ? <SkeletonGrid n={3} h={200} cls="g1" /> : <Stagger className="grid">{trainings.data?.items.map((x) => <OppCard key={x.id} o={x} kind="training" />)}</Stagger>}
          </div>
          <div>
            <div className="section-head" style={{ marginBottom: "1.5rem" }}><div><Reveal><span className="eyebrow">Employment</span></Reveal><h2 style={{ marginTop: ".7rem", fontSize: "2rem" }}><SplitText text="Craft & tourism work" inView /></h2></div><Link className="link" to="/jobs">View all <Icon name="arrow" size={16} /></Link></div>
            {jobs.loading ? <SkeletonGrid n={3} h={200} cls="g1" /> : <Stagger className="grid">{jobs.data?.items.map((j) => <OppCard key={j.id} o={j} kind="job" />)}</Stagger>}
          </div>
        </div>
      </section>

      <section className="container">
        <Reveal className="glow-border">
          <div className="panel-tint" style={{ padding: "clamp(2rem,5vw,4rem)", display: "grid", gap: "1.5rem", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", alignItems: "center", background: "linear-gradient(160deg, #fbf3e0, var(--ivory))", border: 0 }}>
            <div><span className="eyebrow">Teach a craft or offer work?</span><h2 style={{ marginTop: ".7rem" }}>Share your skill. Grow the tradition.</h2></div>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <Magnetic><Link className="btn" to="/register?role=artisan">Offer training</Link></Magnetic>
              <Magnetic><Link className="btn teal" to="/register?role=employer">Post opportunities</Link></Magnetic>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
