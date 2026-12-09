import { PHOTOS } from "../photos";
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api, DEMO } from "../api";
import { useAuth } from "../auth";
import { useApi } from "../hooks";
import Art from "../ui/Art";
import { DistrictPicker } from "../ui/pickers";
import { Field, Icon, PageHead, Reveal, Stagger, ease, item, useToast } from "../ui/kit";

const PROBLEMS = [
  ["Discovery gap", "People may not know which traditional skills are practised in their region or where to learn them."],
  ["Information gap", "Details about artisans, trainers, fees, duration and locations are scattered across sources."],
  ["Visibility gap", "Trainers and craft businesses may lack an accessible place to publish programmes and openings."],
  ["Training gap", "Learners find it hard to connect with experienced artisans and suitable programmes."],
  ["Employment gap", "People with traditional skills struggle to discover apprenticeships and craft jobs."],
  ["Tourism information gap", "Visitors can't easily find cultural experiences, crafts and services in one place."],
];

export function About() {
  return (
    <>
      <PageHead eyebrow="About the project" title={<>A platform for <span className="serif-italic">living crafts</span></>}
        text="Local Traditional Skill Development, Tourism and Employment Information Portal — a full-stack Computer Science Engineering project focused on three places — Mysuru (Karnataka), Salem (Tamil Nadu) and Dhanbad (Jharkhand)." />
      <section className="container">
        <Reveal><h2 style={{ fontSize: "2rem", marginBottom: "1.5rem" }}>Problems we address</h2></Reveal>
        <Stagger className="grid g3">{PROBLEMS.map(([t, d], i) => (
          <motion.div key={t} className="problem" variants={item}><div className="n">0{i + 1}</div><h3 style={{ margin: ".4rem 0" }}>{t}</h3><p className="muted small">{d}</p></motion.div>
        ))}</Stagger>
      </section>
      <section className="container section">
        <div className="grid g2" style={{ alignItems: "center" }}>
          <Reveal><div className="card" style={{ aspectRatio: "4/3" }}><Art motif="inlay" /></div></Reveal>
          <Reveal delay={0.1} className="stack">
            <span className="eyebrow">Content accuracy</span>
            <h2 style={{ fontSize: "2.2rem" }}>Honest by design</h2>
            <p className="muted">Every listing carries one of four statuses: <b>Verified</b>, <b>Pending verification</b>, <b>Sample data</b> or <b>Inactive</b>. Craft entries cite their source (for example the Government of India GI Registry or district administration websites) and show when they were last updated.</p>
            <p className="muted">Artisan names, phone numbers, fees, seats, vacancies and statistics are never invented. Until local field verification is complete, demonstration records are clearly labelled as samples. Candidate crafts for Dhanbad are drawn from the wider Jharkhand tradition and remain <i>pending</i> until confirmed.</p>
          </Reveal>
        </div>
      </section>
      <section className="container">
        <Reveal><h2 style={{ fontSize: "2rem", marginBottom: "1.5rem" }}>Technology</h2></Reveal>
        <Stagger className="grid g4">{[["React + Vite", "Responsive SPA with route-based pages and animated interactions."], ["Flask REST API", "Token authentication, role-based access control, validation and audit logs."],
          ["MySQL", "26 relational tables with foreign keys, indexes, soft deletion and timestamps."], ["Optional Gemini RAG", "Assistant grounded in portal records with a deterministic fallback."]].map(([t, d]) => (
          <motion.div key={t} className="panel" variants={item}><h3>{t}</h3><p className="muted small" style={{ marginTop: ".4rem" }}>{d}</p></motion.div>
        ))}</Stagger>
      </section>
      <section className="container section" style={{ paddingTop: 0 }}>
        <Reveal><h2 style={{ fontSize: "1.6rem", marginBottom: ".8rem" }}>Photo credits</h2></Reveal>
        <p className="muted small" style={{ maxWidth: 760 }}>Photographs of real places are from Wikimedia Commons and are used under their free licences; each link opens the file page with its licence. Dancer, garland and mandala illustrations are original artwork made for this project.</p>
        <ul className="credits">{Object.entries(PHOTOS).map(([k, p]) => <li key={k}><a className="link" href={p.page} target="_blank" rel="noreferrer">{p.file}</a> — {p.by}</li>)}</ul>
      </section>
    </>
  );
}


export function NotFound() {
  return (
    <section className="container section" style={{ textAlign: "center" }}>
      <h1>404</h1><p className="muted" style={{ margin: "1rem 0 2rem" }}>This page doesn't exist.</p><Link className="btn" to="/">Back home</Link>
    </section>
  );
}

/* ------------------------------------------------------------------ auth -- */
const DEMO_ACCOUNTS = [["Learner", "learner@demo.local", "Learner@1234"], ["Artisan", "artisan@demo.local", "Artisan@1234"],
  ["Employer", "employer@demo.local", "Employer@1234"], ["Admin", "admin@portal.local", "Admin@1234"]];

function AuthShell({ children, quote, motif }) {
  return (
    <div className="auth-wrap">
      <div className="auth-art"><Art motif={motif} /><motion.div className="quote" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 0.3 }}>{quote}</motion.div></div>
      <div className="auth-form"><motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease }}>{children}</motion.div></div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (e, em = email, p = pw) => {
    e?.preventDefault(); setBusy(true); setErr("");
    try { const u = await login(em, p); nav(loc.state?.from || (u.role === "admin" ? "/admin" : "/dashboard")); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <AuthShell motif="silk" quote={<>“Every thread carries <em style={{ color: "var(--gold-2)" }}>a story</em> worth passing on.”</>}>
      <span className="eyebrow">Welcome back</span>
      <h2 style={{ margin: ".6rem 0 1.6rem" }}>Log in</h2>
      <form className="stack" onSubmit={go}>
        <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Password"><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></Field>
        {err && <div className="error-text">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
      </form>
      <p className="small muted" style={{ marginTop: "1.2rem" }}>New here? <Link className="link" to="/register">Create an account</Link></p>
      <div className="divider" />
      <p className="small" style={{ fontWeight: 700, marginBottom: ".6rem" }}>Demo accounts {DEMO ? "(preview mode)" : "(seeded)"}</p>
      <div className="demo-accounts">{DEMO_ACCOUNTS.map(([r, em, p]) => (
        <button key={r} type="button" onClick={() => { setEmail(em); setPw(p); go(null, em, p); }}><b>{r}</b><br /><span className="muted">{em}</span></button>
      ))}</div>
    </AuthShell>
  );
}

const ROLES = [["learner", "Learner", "Explore crafts, apply for training and jobs."], ["artisan", "Artisan / Trainer", "Publish training programmes and apprenticeships."], ["employer", "Employer", "Post craft & tourism opportunities."]];
export function Register() {
  const { register } = useAuth();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [f, setF] = useState({ role: sp.get("role") || "learner", name: "", email: "", password: "", region_id: "", org_name: "", org_type: "craft" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await register({ ...f, region_id: f.region_id ? Number(f.region_id) : null }); nav("/dashboard"); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <AuthShell motif="venpattu" quote={<span style={{ color: "var(--ink)" }}>“Discover. Connect. Learn. <em style={{ color: "var(--maroon)" }}>Work.</em>”</span>}>
      <span className="eyebrow">Join the portal</span>
      <h2 style={{ margin: ".6rem 0 1.4rem" }}>Create your account</h2>
      <div className="role-pick" style={{ marginBottom: "1.2rem" }}>
        {ROLES.map(([v, l, d]) => (
          <button type="button" key={v} className={f.role === v ? "on" : ""} onClick={() => setF({ ...f, role: v })}>
            <Icon name={v === "learner" ? "book" : v === "artisan" ? "spark" : "briefcase"} /><b>{l}</b><span className="small muted">{d}</span>
          </button>
        ))}
      </div>
      <form className="form-grid" onSubmit={submit}>
        <Field label="Full name" className="full"><input required value={f.name} onChange={up("name")} maxLength={120} /></Field>
        <Field label="Email"><input type="email" required value={f.email} onChange={up("email")} autoComplete="email" /></Field>
        <Field label="Password" hint="8+ characters with letters and numbers"><input type="password" required value={f.password} onChange={up("password")} autoComplete="new-password" /></Field>
        <Field label={f.role === "artisan" ? "Place (required)" : "Place"} className="full">
          <DistrictPicker value={f.region_id} required={f.role === "artisan"} onChange={(v) => setF((x) => ({ ...x, region_id: v }))} />
        </Field>
        {f.role === "employer" && <>
          <Field label="Organisation name"><input required value={f.org_name} onChange={up("org_name")} /></Field>
          <Field label="Organisation type"><select value={f.org_type} onChange={up("org_type")}><option value="craft">Craft business / workshop</option><option value="tourism">Tourism business</option><option value="training">Training provider</option><option value="other">Other</option></select></Field>
        </>}
        {f.role !== "learner" && <div className="notice full"><Icon name="shield" />Your profile will be reviewed by an administrator before it appears publicly.</div>}
        {err && <div className="error-text full">{err}</div>}
        <div className="full"><button className="btn block" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button></div>
      </form>
      <p className="small muted" style={{ marginTop: "1.2rem" }}>Already registered? <Link className="link" to="/login">Log in</Link></p>
    </AuthShell>
  );
}
