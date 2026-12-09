import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../api";
import { useAuth } from "../auth";
import { daysLeft, fmtDate, money, useApi } from "../hooks";
import Art, { RegionArt } from "../ui/Art";
import { PHOTOS } from "../photos";
import { DestCard, OppCard, SaveButton, SkillCard } from "../ui/cards";
import { DemoNotice, Empty, ErrorBox, Field, Icon, Modal, Reveal, SourceBox, Stagger, Tabs, VBadge, ease, initials, useToast } from "../ui/kit";
import { Parallax, SplitText } from "../ui/motion";
import { sceneColors, stateTheme } from "../themes";

function Loading() {
  return <div className="container"><div className="skeleton" style={{ height: 380, marginTop: "1.5rem", borderRadius: 26 }} /><div className="skeleton" style={{ height: 240, marginTop: "2rem" }} /></div>;
}

function Hero({ motif, accent, image, photo, crumbs, eyebrow, title, sub, badges, colors }) {
  return (
    <div className="container">
      <nav className="crumbs" aria-label="Breadcrumb">{crumbs.map(([to, l], i) => <span key={i}>{to ? <Link to={to}>{l}</Link> : l}{i < crumbs.length - 1 && " / "}</span>)}</nav>
      <motion.div className="detail-hero" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease }}>
        {typeof motif === "string" ? <Parallax speed={0.2} style={{ position: "absolute", inset: "-50px 0", zIndex: -2 }}><Art motif={motif} accent={accent} image={image} photo={photo} credit colors={colors} /></Parallax> : motif}
        <div className="inner">
          <div className="row" style={{ marginBottom: "1rem" }}>{badges}</div>
          {eyebrow && <div className="state" style={{ fontSize: ".75rem", letterSpacing: ".2em", textTransform: "uppercase", fontWeight: 700, opacity: 0.85 }}>{eyebrow}</div>}
          {typeof title === "string" ? <SplitText as="h1" text={title} delay={0.2} /> : <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.15 }}>{title}</motion.h1>}
          {sub && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ delay: 0.3 }} style={{ maxWidth: 640, marginTop: ".7rem", fontSize: "1.08rem" }}>{sub}</motion.p>}
        </div>
      </motion.div>
    </div>
  );
}

export function ReportButton({ type, id }) {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const send = async () => {
    try { const r = await api("/reports", { method: "POST", body: { entity_type: type, entity_id: id, reason } }); toast(r.message); setOpen(false); setReason(""); }
    catch (e) { toast(e.message, "error"); }
  };
  if (!user) return null;
  return (
    <>
      <button className="btn ghost xs" onClick={() => setOpen(true)}><Icon name="flag" size={14} />Report inaccurate info</button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <h3>Report this listing</h3>
        <p className="muted small" style={{ margin: ".5rem 0 1rem" }}>Tell the administrators what looks inaccurate or misleading.</p>
        <Field label="Reason"><textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /></Field>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: "1rem" }}><button className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn sm" disabled={reason.trim().length < 5} onClick={send}>Send report</button></div>
      </Modal>
    </>
  );
}

const Section = ({ title, children, d = 0 }) => children ? <Reveal delay={d}><h3>{title}</h3><p>{children}</p></Reveal> : null;

/* ---------------------------------------------------------------- skill --- */
export function SkillDetail() {
  const { slug } = useParams();
  const r = useApi(`/skills/${slug}`);
  const [tab, setTab] = useState("training");
  if (r.loading) return <Loading />;
  if (r.error) return <div className="container section"><ErrorBox error={r.error} /></div>;
  const { skill: s, trainings, apprenticeships, jobs, destinations } = r.data;
  const pending = s.verification.status === "pending";
  return (
    <>
      <Hero motif={s.motif} accent={s.region?.accent} image={s.image_url} photo={PHOTOS[s.slug]} title={s.name} sub={s.summary}
        eyebrow={`${s.category?.name} · ${s.region?.name}, ${s.region?.state}`}
        crumbs={[["/", "Home"], ["/skills", "Skills"], [null, s.name]]}
        badges={<><VBadge status={s.verification.status} />{s.gi_status && <span className="badge plain">{s.gi_status}</span>}</>} />
      <div className="container detail-grid">
        <article className="prose">
          {pending && <div className="notice" style={{ marginBottom: "1.5rem" }}><Icon name="info" />This entry is a candidate awaiting verification. It should not be treated as confirmed fact until local verification is complete.</div>}
          <Section title="About the craft">{s.description}</Section>
          <Section title="History & cultural background" d={0.05}>{s.history}</Section>
          <Section title="Tools & materials" d={0.1}>{s.tools_materials}</Section>
          <Section title="Traditional techniques" d={0.1}>{s.techniques}</Section>
          <div style={{ marginTop: "3rem" }}>
            <Tabs id="skilltabs" value={tab} onChange={setTab} tabs={[
              { value: "training", label: `Training (${trainings.length + apprenticeships.length})` },
              { value: "jobs", label: `Jobs (${jobs.length})` }, { value: "places", label: `Places (${destinations.length})` }]} />
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
              {tab === "training" && (trainings.length + apprenticeships.length ? <Stagger className="grid g2">{trainings.map((t) => <OppCard key={t.id} o={t} kind="training" />)}{apprenticeships.map((t) => <OppCard key={"a" + t.id} o={t} kind="apprenticeship" />)}</Stagger> : <Empty title="No training listed yet" />)}
              {tab === "jobs" && (jobs.length ? <Stagger className="grid g2">{jobs.map((j) => <OppCard key={j.id} o={j} kind="job" />)}</Stagger> : <Empty title="No related jobs right now" text="Approved vacancies linked to this craft will appear here." />)}
              {tab === "places" && (destinations.length ? <Stagger className="grid g2">{destinations.map((d) => <DestCard key={d.id} d={d} />)}</Stagger> : <Empty title="No linked destinations" />)}
            </motion.div>
          </div>
        </article>
        <aside className="sticky">
          <div className="panel">
            <dl className="facts">
              <div><dt>Region</dt><dd><Link to={`/regions/${s.region.slug}`} className="link">{s.region.name}</Link></dd></div>
              <div><dt>District</dt><dd>{s.region.district}</dd></div>
              <div><dt>Category</dt><dd>{s.category.name}</dd></div>
              <div><dt>Training available</dt><dd>{trainings.length ? `${trainings.length} programme(s)` : "Not yet"}</dd></div>
              <div><dt>Skill ID</dt><dd>#{s.id}</dd></div>
            </dl>
            <div className="row" style={{ marginTop: "1.2rem" }}><SaveButton type="skill" id={s.id} /><Link to={`/training?skill=${s.slug}`} className="btn sm" style={{ flex: 1 }}>Find training</Link></div>
            <SourceBox v={s.verification} />
            <div style={{ marginTop: "1rem" }}><ReportButton type="skill" id={s.id} /></div>
          </div>
        </aside>
      </div>
    </>
  );
}


/* --------------------------------------------- training / appr / job --- */
const OPP = {
  training: { api: "/trainings", key: "training", crumb: ["/training", "Training"] },
  apprenticeship: { api: "/apprenticeships", key: "apprenticeship", crumb: ["/apprenticeships", "Apprenticeships"] },
  job: { api: "/jobs", key: "job", crumb: ["/jobs", "Jobs"] },
};
export function OppDetail({ kind }) {
  const cfg = OPP[kind];
  const { id } = useParams();
  const r = useApi(`${cfg.api}/${id}`);
  const { user, refreshMeta } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  if (r.loading) return <Loading />;
  if (r.error) return <div className="container section"><ErrorBox error={r.error} /></div>;
  const o = r.data[cfg.key];
  const dl = daysLeft(o.deadline);
  const closed = dl !== null && dl < 0;
  const apply = async () => {
    setBusy(true);
    try { const x = await api(`${cfg.api}/${o.id}/apply`, { method: "POST", body: { message: msg } }); setDone(x); toast("Application submitted"); refreshMeta(); }
    catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };
  const start = () => {
    if (!user) { toast("Log in as a learner to apply", "error"); nav("/login"); return; }
    if (user.role !== "learner") { toast("Only learner accounts can apply", "error"); return; }
    setDone(null); setOpen(true);
  };
  const owner = o.artisan?.name || o.employer?.name;
  return (
    <>
      <Hero motif={o.skill?.motif || (kind === "job" ? "generic" : "generic")} accent={o.region?.accent} title={o.title}
        sub={owner && `Offered by ${owner}`} eyebrow={`${kind === "job" ? o.category.replace("_", " ") : o.skill?.name} · ${o.region?.name}`}
        crumbs={[["/", "Home"], cfg.crumb, [null, o.title]]} badges={<VBadge status={o.verification.status} />} />
      <div className="container detail-grid">
        <article className="prose">
          {o.verification.status === "demo" && <DemoNotice />}
          <Section title="Description">{o.description}</Section>
          <Section title="Eligibility">{o.eligibility}</Section>
          <Section title="Required skills">{o.required_skills}</Section>
          <Section title="Experience">{o.experience_required}</Section>
          <Section title="How to apply">{o.application_method || "Apply through this portal using the Apply button. You can track your application status under My Applications."}</Section>
          <Reveal><h3>Application process</h3>
            <div className="grid g4" style={{ gap: ".7rem" }}>{["Submitted", "Under Review", "Accepted / Rejected", "Completed"].map((s, i) => (
              <div key={s} className="panel" style={{ padding: "1rem" }}><div className="small muted" style={{ fontWeight: 800 }}>STEP {i + 1}</div><b>{s}</b></div>))}</div>
          </Reveal>
        </article>
        <aside className="sticky">
          <div className="panel">
            <dl className="facts">
              {o.skill && <div><dt>Skill</dt><dd><Link className="link" to={`/skills/${o.skill.slug}`}>{o.skill.name}</Link></dd></div>}
              {o.artisan && <div><dt>Trainer</dt><dd>{o.artisan.name}</dd></div>}
              {o.employer && <div><dt>Employer</dt><dd>{o.employer.name}</dd></div>}
              <div><dt>Location</dt><dd>{o.location || "—"}</dd></div>
              {o.duration && <div><dt>Duration</dt><dd>{o.duration}</dd></div>}
              {kind === "training" && <div><dt>Fee</dt><dd>{money(o.fee)}</dd></div>}
              {kind === "training" && <div><dt>Mode</dt><dd style={{ textTransform: "capitalize" }}>{o.mode?.replace("_", " ")}</dd></div>}
              {kind === "apprenticeship" && <div><dt>Stipend</dt><dd>{o.stipend || "Not provided"}</dd></div>}
              {kind === "job" && <div><dt>Compensation</dt><dd>{o.compensation || "Not provided"}</dd></div>}
              {o.seats != null && <div><dt>Seats</dt><dd>{o.seats}</dd></div>}
              <div><dt>Deadline</dt><dd style={{ color: dl !== null && dl <= 7 ? "var(--maroon)" : undefined }}>{fmtDate(o.deadline)}{dl !== null && dl >= 0 && ` (${dl}d)`}</dd></div>
            </dl>
            <div className="row" style={{ marginTop: "1.2rem" }}>
              <SaveButton type={kind} id={o.id} />
              <button className="btn" style={{ flex: 1 }} disabled={closed} onClick={start}>{closed ? "Applications closed" : "Apply now"}</button>
            </div>
            <SourceBox v={o.verification} />
            <div style={{ marginTop: "1rem" }}><ReportButton type={kind} id={o.id} /></div>
          </div>
        </aside>
      </div>
      <Modal open={open} onClose={() => setOpen(false)}>
        {done ? (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: "center", padding: "1rem" }}>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}
              style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--teal)", color: "#fff", display: "grid", placeItems: "center", margin: "0 auto 1rem" }}><Icon name="check" size={34} stroke={2.4} /></motion.div>
            <h3>Application received</h3>
            <p className="muted" style={{ margin: ".6rem 0 1.4rem" }}>{done.message}</p>
            <div className="row" style={{ justifyContent: "center" }}><button className="btn ghost sm" onClick={() => setOpen(false)}>Close</button><Link className="btn sm" to="/applications">Track application</Link></div>
          </motion.div>
        ) : (
          <>
            <h3>Apply — {o.title}</h3>
            <p className="muted small" style={{ margin: ".5rem 0 1rem" }}>Your profile (name, experience level and bio) will be shared with {owner}.</p>
            <Field label="Message to the reviewer (optional)"><textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} placeholder="Why are you interested? Any prior experience?" /></Field>
            <div className="row" style={{ justifyContent: "flex-end", marginTop: "1rem" }}><button className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn sm" disabled={busy} onClick={apply}>{busy ? "Submitting…" : "Submit application"}</button></div>
          </>
        )}
      </Modal>
    </>
  );
}

/* ---------------------------------------------------------- destination -- */
export function DestinationDetail() {
  const { slug } = useParams();
  const r = useApi(`/destinations/${slug}`);
  if (r.loading) return <Loading />;
  if (r.error) return <div className="container section"><ErrorBox error={r.error} /></div>;
  const { destination: d, jobs } = r.data;
  return (
    <>
      <Hero motif={d.motif} image={d.image_url} photo={PHOTOS[d.slug]} colors={d.region?.state_slug ? sceneColors(stateTheme(d.region.state_slug)) : undefined} title={d.name} sub={d.summary} eyebrow={`${d.kind} · ${d.region?.name}, ${d.region?.state}`}
        crumbs={[["/", "Home"], ["/tourism", "Tourism"], [null, d.name]]} badges={<VBadge status={d.verification.status} />} />
      <div className="container detail-grid">
        <article className="prose">
          <Section title="About">{d.description}</Section>
          <Section title="Cultural & historical significance">{d.significance}</Section>
          <Reveal><h3>Visitor information</h3><p>{d.visitor_info || "Opening hours, ticket prices and facilities are not published here until verified. Please check the official source linked alongside before visiting."}</p></Reveal>
          {d.related_skills.length > 0 && <Reveal><h3>Related traditional crafts</h3><Stagger className="grid g2">{d.related_skills.map((s) => <SkillCard key={s.id} s={s} />)}</Stagger></Reveal>}
          <Reveal><h3>Local experiences & services</h3>
            {d.services.length ? <div className="grid">{d.services.map((s) => (
              <div key={s.id} className="panel spread" style={{ padding: "1rem 1.2rem" }}><div><b>{s.name}</b><div className="small muted" style={{ textTransform: "capitalize" }}>{s.service_type.replace("_", " ")} · {s.description}</div></div><VBadge status={s.verification.status} /></div>
            ))}</div> : <p>No verified local services listed yet.</p>}
          </Reveal>
          {jobs.length > 0 && <Reveal><h3>Tourism-linked work nearby</h3><div className="grid g2">{jobs.map((j) => <OppCard key={j.id} o={j} kind="job" />)}</div></Reveal>}
        </article>
        <aside className="sticky">
          <div className="panel">
            <dl className="facts">
              <div><dt>Region</dt><dd><Link className="link" to={`/regions/${d.region.slug}`}>{d.region.name}</Link></dd></div>
              <div><dt>Type</dt><dd>{d.kind}</dd></div>
              <div><dt>Location</dt><dd>{d.location}</dd></div>
            </dl>
            <div className="row" style={{ marginTop: "1.2rem" }}><SaveButton type="destination" id={d.id} />
              <a className="btn sm" style={{ flex: 1 }} target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.name + " " + d.region.name)}`}><Icon name="map" size={15} />Open in Maps</a></div>
            <SourceBox v={d.verification} />
            <div style={{ marginTop: "1rem" }}><ReportButton type="destination" id={d.id} /></div>
          </div>
        </aside>
      </div>
    </>
  );
}
