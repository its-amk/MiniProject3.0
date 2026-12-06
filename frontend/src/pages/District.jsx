/* Cinematic place page for Mysuru, Salem and Dhanbad: a pinned full-screen scene that
   zooms as you scroll, a letter-by-letter title, chapter navigation, a fact file, a
   locator map, drag rails and a journey on to the other two places. Nothing is
   invented: empty chapters say the content is being documented. */
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useApi } from "../hooks";
import Art, { RegionArt } from "../ui/Art";
import IndiaMap from "../ui/IndiaMap";
import { DestCard, OppCard, SkillCard } from "../ui/cards";
import { Counter, ErrorBox, Icon, Reveal, Stagger, ease } from "../ui/kit";
import { DragRail, Dust, Magnetic, SplitText } from "../ui/motion";
import { districtTheme, sceneColors, themeVars } from "../themes";
import { loadScriptFonts } from "../i18n";
import { Postcard } from "../ui/tourism";
import { PLACE_ORDER } from "./Home";
import { Livelihood, productMotif } from "../ui/products";

const CHAPTERS = [["overview", "Overview"], ["makes", "Livelihood"], ["crafts", "Crafts"], ["places", "Places"], ["work", "Work"], ["journey", "Journey"]];

function CinemaHero({ g, state, capitalOf, position, motif, th, lead }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.35]);
  const artY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const titleY = useTransform(scrollYProgress, [0, 0.8], ["0%", "-60%"]);
  const fade = useTransform(scrollYProgress, [0, 0.65], [1, 0]);
  const shade = useTransform(scrollYProgress, [0, 1], [0.35, 0.85]);
  const letters = [...g.name];
  return (
    <section className="cinema" ref={ref}>
      <div className="cinema-sticky">
        <motion.div className="cinema-art" style={reduce ? null : { scale, y: artY }}><RegionArt slug={g.slug} motif={motif} colors={sceneColors(th)} /></motion.div>
        <div className="theme-band" style={{ zIndex: 0, height: 18 }} />
        <motion.div className="cinema-shade" style={{ opacity: shade }} />
        <Dust n={26} />
        <motion.div className="cinema-copy container" style={reduce ? null : { y: titleY, opacity: fade }}>
          <motion.div className="row" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.3 }}>
            {state && <span className="badge cinema-badge"><Icon name="map" size={13} /> {state.name}</span>}
            <span className="badge cinema-badge">Place {position.index} of {position.total}</span>
          </motion.div>
          <h1 className="cinema-title" aria-label={g.name}>
            {letters.map((ch, i) => (
              <motion.span key={i} aria-hidden="true" initial={{ opacity: 0, y: "60%", rotateX: -80, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)" }} transition={{ duration: 1.1, ease, delay: 0.45 + i * 0.045 }}>
                {ch === " " ? " " : ch}
              </motion.span>
            ))}
          </h1>
          <motion.p className="cinema-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.9 + letters.length * 0.03 }}>
            {g.tagline || `A district of ${g.state}`}
          </motion.p>
          {lead && (
            <motion.div className="cinema-known" initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, ease, delay: 1.2 + letters.length * 0.03 }}>
              <span>Known for</span><b>{lead.name}</b><small>ODOP</small>
            </motion.div>
          )}
        </motion.div>
        <motion.div className="cinema-cue" style={{ opacity: fade }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
          <span>Scroll to explore</span><i />
        </motion.div>
      </div>
    </section>
  );
}

function ChapterNav({ counts }) {
  const [active, setActive] = useState("overview");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  useEffect(() => {
    const els = CHAPTERS.map(([id]) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  const go = (id) => {
    const el = document.getElementById(id); if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 140;
    window.__lenis ? window.__lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: "smooth" });
  };
  return (
    <div className="chapnav">
      <div className="container chapnav-inner">
        {CHAPTERS.map(([id, label], i) => (
          <button key={id} className={active === id ? "on" : ""} onClick={() => go(id)}>
            <span className="cn">0{i + 1}</span>{label}{counts[id] > 0 && <sup>{counts[id]}</sup>}
            {active === id && <motion.span layoutId="chapline" className="chapline" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
          </button>
        ))}
      </div>
      <motion.div className="chapprogress" style={{ scaleX: progress }} />
    </div>
  );
}

function Chapter({ id, n, title, kicker, children }) {
  return (
    <section id={id} className="chapter container">
      <div className="chapter-head">
        <motion.span className="chapter-num" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 1, ease }}>0{n}</motion.span>
        <div>
          <Reveal><span className="eyebrow">{kicker}</span></Reveal>
          <h2 style={{ marginTop: ".5rem" }}><SplitText text={title} inView /></h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function EmptyChapter({ motif, title, text, cta, to, th }) {
  return (
    <Reveal className="empty-chapter">
      <div className="ec-art"><Art motif={motif} colors={th ? sceneColors(th) : undefined} /></div>
      <div className="ec-body">
        <span className="badge pending"><i />Being documented</span>
        <h3>{title}</h3>
        <p className="muted">{text}</p>
        <Magnetic><Link to={to} className="btn sm">{cta} <Icon name="arrow" size={15} /></Link></Magnetic>
      </div>
    </Reveal>
  );
}

function StateVoice({ state }) {
  useEffect(() => { loadScriptFonts(); }, []);
  return (
    <Reveal className="state-voice">
      <span className="sv-b">The voice of {state.name} · {state.language}</span>
      <span className="sv-q" dir="auto">“{state.quote.text}”</span>
      <span className="sv-e">{state.quote.en} — {state.quote.by}</span>
    </Reveal>
  );
}

export default function District() {
  const { slug } = useParams();
  const r = useApi(`/regions/${slug}`);
  const states = useApi("/states");
  const all = useApi("/regions?counts=1");
  if (r.loading) return <div className="cinema"><div className="cinema-sticky skeleton" style={{ borderRadius: 0 }} /></div>;
  if (r.error) return <div className="container section"><ErrorBox error={r.error} /></div>;
  const { region: g, state, capital_of, skills, destinations, trainings, jobs } = r.data;
  const order = PLACE_ORDER.includes(g.slug) ? PLACE_ORDER : [g.slug];
  const at = order.indexOf(g.slug);
  const position = { index: at + 1, total: order.length };
  const others = (all.data?.items || []).filter((x) => x.slug !== g.slug).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  const nextSlug = order[(at + 1) % order.length], prevSlug = order[(at - 1 + order.length) % order.length];
  const nameOf = (sl) => (all.data?.items || []).find((x) => x.slug === sl)?.name || sl.charAt(0).toUpperCase() + sl.slice(1);
  const products = r.data.products || [];
  const lead = products.find((p) => p.kind === "craft") || products[0];
  const th = districtTheme(state?.slug, g.slug, destinations[0]?.motif || (lead && productMotif(lead)));
  const motif = th.motif;
  const counts = { makes: products.length, crafts: skills.length, places: destinations.length, work: trainings.length + jobs.length };
  const q = `state=${state?.slug || ""}&region=${g.slug}`;
  return (
    <div className="district" style={themeVars(th)}>
      <CinemaHero g={g} state={state} capitalOf={capital_of} position={position} motif={motif} th={th} lead={lead} />
      <ChapterNav counts={counts} />

      <Chapter id="overview" n={1} kicker="Fact file" title={`Meet ${g.name}`}>
        <div className="passport-grid">
          <Reveal className="passport">
            <div className="pp-top"><span className="pp-label">Fact file</span><span className="pp-no">Place {position.index} of {position.total}</span></div>
            <h3 className="pp-name">{g.name}</h3>
            <dl className="pp-fields">
              <div><dt>State</dt><dd>{g.state}</dd></div>
              <div><dt>District</dt><dd>{g.district || g.name}</dd></div>
              <div><dt>Language of the state</dt><dd>{state?.language || "—"}</dd></div>
              <div><dt>Known for</dt><dd>{lead?.name || "—"}</dd></div>
              <div style={{ gridColumn: "1 / -1" }}><dt>District theme</dt><dd className="district-theme-name"><i style={{ background: th.secondary }} /><i style={{ background: th.accent }} />{th.name}</dd></div>
            </dl>
            <div className="pp-stats">
              {[["makes", "Products"], ["crafts", "Crafts"], ["places", "Places"], ["work", "Opportunities"]].map(([k, l]) => (
                <div key={k}><b><Counter to={counts[k]} /></b><span>{l}</span></div>
              ))}
            </div>
            <div className="pp-source">Listed in the <a href={g.source_url || "https://igod.gov.in/sg/district/states"} target="_blank" rel="noreferrer">{g.source_name || "official district directory"} ↗</a></div>
          </Reveal>
          <Reveal delay={0.1} className="locator">
            <span className="eyebrow">Where it sits</span>
            <h3 style={{ margin: ".5rem 0 1rem" }}>{g.name} is in {g.state}</h3>
            {states.data ? <IndiaMap states={states.data.items} highlight={state?.slug} compact /> : <div className="skeleton" style={{ height: 300 }} />}
            <p className="small muted" style={{ marginTop: ".8rem" }}>Map of India (simplified). The highlighted state is {g.state}.</p>
          </Reveal>
        </div>
        {state?.quote && <StateVoice state={state} />}
      </Chapter>

      <Chapter id="makes" n={2} kicker="Livelihood · One District One Product" title={`What ${g.name} makes`}>
        <Livelihood products={products} g={g} th={th} stateSlug={state?.slug} />
      </Chapter>

      <Chapter id="crafts" n={3} kicker="Traditional skills" title={skills.length ? `Crafts of ${g.name}` : "Detailed craft profiles"}>
        {skills.length ? <DragRail>{skills.map((s) => <div key={s.id} className="rail-slot"><SkillCard s={s} /></div>)}</DragRail>
          : <EmptyChapter motif="loom" th={th} title={`Detailed craft profiles for ${g.name} are being written`} text={`${products.some((p) => p.kind === "craft") ? "The official craft above is confirmed; " : ""}step-by-step skill profiles (tools, process, GI status) are published only with a reliable source, like the GI Registry or a government handicrafts department.`} cta="Browse all crafts" to="/skills" />}
      </Chapter>

      <Chapter id="places" n={4} kicker="Tourism & heritage" title={destinations.length ? "Places that tell its story" : "Places, coming soon"}>
        {destinations.length ? <DragRail>{destinations.map((d) => <div key={d.id} className="rail-slot"><DestCard d={d} tall /></div>)}</DragRail>
          : <EmptyChapter motif="temple" th={th} title={`Sightseeing in ${g.name} is being documented`} text={`${products.some((p) => p.kind === "tourism") ? "Tourism is this district's official focus product (see Livelihood). " : ""}Heritage sites are added once they can be sourced to an official tourism or district website.`} cta="Explore all destinations" to={`/tourism?state=${state?.slug || ""}`} />}
      </Chapter>


      <Chapter id="work" n={5} kicker="Training & employment" title="Learn and work here">
        {trainings.length + jobs.length ? <Stagger className="grid g3">{trainings.map((t) => <OppCard key={"t" + t.id} o={t} kind="training" />)}{jobs.map((j) => <OppCard key={"j" + j.id} o={j} kind="job" />)}</Stagger>
          : <EmptyChapter motif="gallery" th={th} title="No openings listed yet" text="Craft workshops and tourism businesses can post training, apprenticeships and jobs — all moderated before publishing." cta="Post an opportunity" to="/register?role=employer" />}
        {(trainings.length + jobs.length) > 0 && <div className="row" style={{ marginTop: "1.4rem" }}><Link className="link" to={`/training?${q}`}>All training here <Icon name="arrow" size={15} /></Link><Link className="link" to={`/jobs?${q}`}>All jobs here <Icon name="arrow" size={15} /></Link></div>}
      </Chapter>

      <Chapter id="journey" n={6} kicker="Continue the journey" title="The other two places">
        <div className="pc-section" style={{ marginBottom: "2.5rem" }}>
          <div><span className="eyebrow">Wish you were here</span><h3 style={{ margin: ".5rem 0", fontSize: "1.8rem" }}>A postcard from {g.name}</h3>
            <p className="muted">Tap to flip — the back carries the voice of {g.state}. Copy the message to share it.</p></div>
          <Postcard slug={g.slug} title={g.name} place={`${g.name}, ${g.state}`} motif={th.motif} quote={state?.quote} stateName={state?.name} stateSlug={state?.slug} />
        </div>
        <div className="grid g2">
          {others.map((o, i) => {
            const ot = districtTheme(o.state_slug, o.slug);
            return (
              <motion.div key={o.slug} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease, delay: i * 0.1 }}>
                <Link to={`/regions/${o.slug}`} className="place-door themed" style={{ ...themeVars(ot), height: 320 }}>
                  <RegionArt slug={o.slug} motif={ot.motif} colors={sceneColors(ot)} />
                  <span className="theme-band" />
                  <div className="pd-body"><div className="pd-state">{o.state}</div><h3>{o.name}</h3><p>{o.tagline}</p>
                    <span className="pd-cta" style={{ opacity: 1, transform: "none" }}>Travel to {o.name} <Icon name="arrow" size={16} /></span></div>
                </Link>
              </motion.div>
            );
          })}
        </div>
        {order.length > 1 && (
          <div className="nextprev">
            <Link to={`/regions/${prevSlug}`} className="np prev"><span className="np-k"><Icon name="back" size={16} /> Previous place</span><span className="np-n">{nameOf(prevSlug)}</span></Link>
            <Link to={`/regions/${nextSlug}`} className="np next"><span className="np-k">Next place <Icon name="arrow" size={16} /></span><span className="np-n">{nameOf(nextSlug)}</span></Link>
          </div>
        )}
      </Chapter>
    </div>
  );
}
