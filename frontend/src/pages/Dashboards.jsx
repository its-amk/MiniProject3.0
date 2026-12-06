import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "../api";
import { useAuth } from "../auth";
import { fmtDate, timeAgo, useApi } from "../hooks";
import { DestCard, OppCard, SkillCard } from "../ui/cards";
import { Empty, Field, Icon, Modal, SkeletonGrid, StatusBadge, Stagger, VBadge, ease, useToast } from "../ui/kit";
import Admin from "./Admin";
import { DistrictPicker } from "../ui/pickers";

export function Sidebar({ items, value, onChange }) {
  return (
    <aside className="side">
      {items.map(([v, l, icon, count]) => (
        <button key={v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>
          {value === v && <motion.span layoutId="side" className="side-bg" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          <Icon name={icon} size={17} />{l}{count > 0 && <span className="count">{count}</span>}
        </button>
      ))}
    </aside>
  );
}

export const Pane = ({ k, children }) => (
  <motion.div key={k} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}>{children}</motion.div>
);

export function Stat({ n, label, accent }) {
  return <motion.div className="stat" style={{ "--accent": accent }} whileHover={{ y: -3 }}><b>{n}</b><span>{label}</span></motion.div>;
}

function Head({ title, sub, children }) {
  return <div className="spread" style={{ marginBottom: "1.6rem" }}><div><h2 style={{ fontSize: "2rem" }}>{title}</h2>{sub && <p className="muted" style={{ marginTop: ".3rem" }}>{sub}</p>}</div>{children}</div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  if (user.role === "admin") return <Admin />;
  if (user.role === "artisan") return <ProviderDash kind="artisan" />;
  if (user.role === "employer") return <ProviderDash kind="employer" />;
  return <LearnerDash />;
}

/* -------------------------------------------------------------- learner --- */
function LearnerDash() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const rec = useApi("/me/recommendations");
  const apps = useApi("/me/applications");
  const saved = useApi("/me/saved", [tab]);
  const items = apps.data?.items || [];
  const count = (s) => items.filter((a) => s.includes(a.status)).length;
  const r = rec.data;
  return (
    <div className="container dash">
      <Sidebar value={tab} onChange={setTab} items={[["overview", "Overview", "grid"], ["recs", "Recommended", "spark"], ["saved", "Saved", "heart", saved.data?.items.length], ["apps", "Applications", "file"]]} />
      <AnimatePresence mode="wait">
        {tab === "overview" && <Pane k="o">
          <Head title={`Hello, ${user.name.split(" ")[0]}`} sub="Your learning journey at a glance."><Link className="btn sm ghost" to="/profile">Edit profile</Link></Head>
          <div className="stat-grid">
            <Stat n={items.length} label="Applications" /><Stat n={count(["submitted", "under_review"])} label="In review" accent="#fdf3dc" />
            <Stat n={count(["accepted", "completed"])} label="Accepted" accent="#e8f4ec" /><Stat n={saved.data?.items.length ?? "–"} label="Saved items" accent="#f3e3e3" />
          </div>
          {r && !r.based_on.interests.length && (
            <div className="notice" style={{ marginTop: "1.5rem" }}><Icon name="info" />Add the crafts you're interested in to your <Link className="link" to="/profile">profile</Link> to get better matches.</div>
          )}
          <h3 style={{ margin: "2.2rem 0 1rem" }}>Top matches for you</h3>
          {rec.loading ? <SkeletonGrid n={2} cls="g2" h={220} /> : r && [...r.trainings, ...r.apprenticeships].length
            ? <Stagger className="grid g2">{r.trainings.slice(0, 2).map((t) => <OppCard key={t.id} o={t} kind="training" match={t.match} />)}{r.apprenticeships.slice(0, 2).map((t) => <OppCard key={"a" + t.id} o={t} kind="apprenticeship" match={t.match} />)}</Stagger>
            : <Empty title="No matches yet" text="Update your interests and region to see recommendations." />}
          <h3 style={{ margin: "2.2rem 0 1rem" }}>Recent applications</h3>
          <AppTable items={items.slice(0, 5)} />
        </Pane>}
        {tab === "recs" && <Pane k="r">
          <Head title="Recommended for you" sub="Rules-based matching — every suggestion explains why it appears." />
          {r && <div className="panel" style={{ marginBottom: "1.5rem" }}>
            <div className="small"><b>Based on:</b> interests — {r.based_on.interests.join(", ") || "none set"} · region — {r.based_on.region || "not set"} · level — {r.based_on.experience_level} · preferred location — {r.based_on.preferred_location || "not set"}</div>
          </div>}
          {rec.loading ? <SkeletonGrid /> : r && <>
            {[["Training", r.trainings, "training"], ["Apprenticeships", r.apprenticeships, "apprenticeship"], ["Jobs", r.jobs, "job"]].map(([l, list, k]) => list.length > 0 && (
              <div key={k} style={{ marginBottom: "2rem" }}><h3 style={{ marginBottom: "1rem" }}>{l}</h3><Stagger className="grid g2">{list.map((o) => <OppCard key={o.id} o={o} kind={k} match={o.match} />)}</Stagger></div>
            ))}
            {r.skills.length > 0 && <div><h3 style={{ marginBottom: "1rem" }}>More crafts in your region</h3><Stagger className="grid g3">{r.skills.map((s) => <SkillCard key={s.id} s={s} />)}</Stagger></div>}
          </>}
        </Pane>}
        {tab === "saved" && <Pane k="s">
          <Head title="Saved favourites" />
          {saved.loading ? <SkeletonGrid /> : saved.data?.items.length ? (
            <Stagger className="grid g3">{saved.data.items.map(({ type, item: x }) => type === "skill" ? <SkillCard key={type + x.id} s={x} />
              : type === "destination" ? <DestCard key={type + x.id} d={x} /> : <OppCard key={type + x.id} o={x} kind={type} />)}</Stagger>
          ) : <Empty title="Nothing saved yet" text="Tap the heart on any craft, place or listing to save it here." action={<Link className="btn sm" to="/skills">Explore skills</Link>} />}
        </Pane>}
        {tab === "apps" && <Pane k="a"><Head title="Applications"><Link className="btn sm ghost" to="/applications">Full history</Link></Head><AppTable items={items} /></Pane>}
      </AnimatePresence>
    </div>
  );
}

const STEPS = ["submitted", "under_review", "accepted", "completed"];
export function AppTable({ items, onWithdraw }) {
  if (!items.length) return <Empty title="No applications yet" text="Find a training programme, apprenticeship or job and apply." action={<Link className="btn sm" to="/training">Browse training</Link>} />;
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Listing</th><th>Type</th><th>Status</th><th>Updated</th>{onWithdraw && <th />}</tr></thead>
      <tbody>{items.map((a) => {
        const idx = STEPS.indexOf(a.status);
        return (
          <tr key={a.type + a.id}>
            <td><b>{a.listing.title}</b><div className="small muted">{a.listing.owner} · {a.listing.region}</div>
              <div className="timeline">{STEPS.map((s, i) => <i key={s} className={a.status === "rejected" && i === 2 ? "bad" : idx >= i || (a.status === "rejected" && i < 2) ? "on" : ""} />)}</div>
              {a.reviewer_note && <div className="small" style={{ marginTop: ".4rem" }}>Note: {a.reviewer_note}</div>}</td>
            <td style={{ textTransform: "capitalize" }}>{a.type}</td>
            <td><StatusBadge status={a.status} label={a.status_label} /></td>
            <td className="small muted">{fmtDate(a.updated_at)}</td>
            {onWithdraw && <td>{["submitted", "under_review"].includes(a.status) && <button className="btn ghost xs" onClick={() => onWithdraw(a)}>Withdraw</button>}</td>}
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}

/* --------------------------------------------- artisan / employer dash --- */
const F = {
  training: [["title", "Programme name", "text", true], ["skill_id", "Traditional skill", "skill", true], ["description", "Description", "textarea"], ["duration", "Duration", "text"],
    ["fee", "Fee (₹, leave blank if not applicable)", "number"], ["location", "Location", "text"], ["seats", "Available seats", "number"], ["eligibility", "Eligibility", "text"],
    ["deadline", "Application deadline", "date"], ["mode", "Mode", "select", false, [["in_person", "In person"], ["hybrid", "Hybrid"], ["online", "Online"]]]],
  apprenticeship: [["title", "Title", "text", true], ["skill_id", "Traditional skill", "skill", true], ["description", "Description", "textarea"], ["duration", "Duration", "text"],
    ["stipend", "Stipend (if any)", "text"], ["location", "Location", "text"], ["seats", "Seats", "number"], ["eligibility", "Eligibility", "text"], ["deadline", "Deadline", "date"]],
  job: [["title", "Job title", "text", true], ["category", "Category", "select", true, [["craft", "Traditional craft"], ["artisan_assistant", "Artisan assistant"], ["workshop", "Craft workshop"], ["handloom", "Handloom / handicraft"], ["tourism", "Tourism"], ["hospitality", "Hospitality"]]],
    ["region_id", "State & district", "region", true], ["skill_id", "Related skill (optional)", "skill"], ["description", "Job description", "textarea", true], ["required_skills", "Required skills", "text"],
    ["experience_required", "Experience", "text"], ["compensation", "Compensation (if provided)", "text"], ["location", "Location", "text"], ["deadline", "Deadline", "date"], ["application_method", "Application method", "text"]],
  service: [["name", "Service name", "text", true], ["service_type", "Type", "select", true, [["guide", "Guide"], ["homestay", "Homestay"], ["food", "Food"], ["transport", "Transport"], ["craft_experience", "Craft experience"], ["retail", "Handicraft retail"], ["other", "Other"]]],
    ["region_id", "State & district", "region", true], ["description", "Description", "textarea"]],
};

function ListingForm({ fields, initial, onSubmit, onCancel }) {
  const skills = useApi("/skills?size=60");
  const [v, setV] = useState(() => Object.fromEntries(fields.map(([k]) => [k, initial?.[k] ?? ""])));
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    const payload = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "" && x !== null));
    try { await onSubmit(payload); } finally { setBusy(false); }
  };
  return (
    <form className="form-grid" onSubmit={submit}>
      {fields.map(([k, label, type, req, opts]) => (
        <Field key={k} label={label} className={type === "textarea" || k === "title" || k === "name" ? "full" : ""}>
          {type === "textarea" ? <textarea required={req} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
            : type === "select" ? <select required={req} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })}><option value="">Select…</option>{opts.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
            : type === "skill" ? <select required={req} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })}><option value="">Select skill…</option>{skills.data?.items.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.region.name}, {s.region.state})</option>)}</select>
            : type === "region" ? <DistrictPicker required={req} value={v[k]} onChange={(x) => setV((o) => ({ ...o, [k]: x }))} />
            : <input required={req} type={type} min={type === "number" ? 0 : undefined} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}
        </Field>
      ))}
      <div className="notice full"><Icon name="shield" />New and edited listings are reviewed by an administrator before they appear publicly.</div>
      <div className="full row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button><button className="btn sm" disabled={busy}>{busy ? "Saving…" : "Submit for review"}</button></div>
    </form>
  );
}

function flatten(kind, o) {
  return { ...o, skill_id: o.skill?.id ?? "", region_id: o.region?.id ?? "", fee: o.fee ?? "" };
}

function ListingManager({ base, kind, label, items, reload }) {
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const save = async (payload) => {
    try {
      const r = edit.id ? await api(`${base}/${edit.id}`, { method: "PUT", body: payload }) : await api(base, { method: "POST", body: payload });
      toast(r.message || "Saved"); setEdit(null); reload();
    } catch (e) { toast(e.message, "error"); }
  };
  const del = async (o) => {
    if (!window.confirm(`Remove “${o.title || o.name}”?`)) return;
    try { await api(`${base}/${o.id}`, { method: "DELETE" }); toast("Removed"); reload(); } catch (e) { toast(e.message, "error"); }
  };
  return (
    <>
      <Head title={label}><button className="btn sm" onClick={() => setEdit({})}><Icon name="plus" size={16} />New</button></Head>
      {items.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Title</th><th>Status</th><th>Details</th><th /></tr></thead>
          <tbody>{items.map((o) => (
            <tr key={o.id}>
              <td><b>{o.title || o.name}</b><div className="small muted">{o.skill?.name || o.service_type || o.category}</div></td>
              <td><VBadge status={o.verification.status} /></td>
              <td className="small muted">{[o.duration, o.location, o.deadline && `Deadline ${fmtDate(o.deadline)}`].filter(Boolean).join(" · ") || o.description}</td>
              <td><div className="row" style={{ flexWrap: "nowrap" }}><button className="btn ghost xs" onClick={() => setEdit(flatten(kind, o))}><Icon name="edit" size={14} /></button><button className="btn ghost xs" onClick={() => del(o)}><Icon name="trash" size={14} /></button></div></td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title={`No ${label.toLowerCase()} yet`} text="Create your first listing — it goes live after approval." />}
      <Modal open={!!edit} onClose={() => setEdit(null)} wide>
        <h3 style={{ marginBottom: "1.2rem" }}>{edit?.id ? "Edit" : "New"} {label.replace(/s$/, "").toLowerCase()}</h3>
        {edit && <ListingForm fields={F[kind]} initial={edit} onSubmit={save} onCancel={() => setEdit(null)} />}
      </Modal>
    </>
  );
}

function ReviewTable({ items, base, reload }) {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const set = async (a, status) => {
    try { await api(`${base}/applications/${a.type}/${a.id}`, { method: "PUT", body: { status, note } }); toast(`Marked ${status.replace("_", " ")}`); setOpen(null); setNote(""); reload(); }
    catch (e) { toast(e.message, "error"); }
  };
  if (!items.length) return <Empty title="No applications yet" text="Applications to your listings will appear here." />;
  return (
    <>
      <div className="table-wrap"><table>
        <thead><tr><th>Applicant</th><th>Listing</th><th>Status</th><th>Received</th><th /></tr></thead>
        <tbody>{items.map((a) => (
          <tr key={a.type + a.id}>
            <td><b>{a.applicant.name}</b><div className="small muted">{a.applicant.experience_level || "—"}</div></td>
            <td>{a.listing.title}<div className="small muted" style={{ textTransform: "capitalize" }}>{a.type}</div></td>
            <td><StatusBadge status={a.status} label={a.status_label} /></td>
            <td className="small muted">{fmtDate(a.created_at)}</td>
            <td><button className="btn ghost xs" onClick={() => { setOpen(a); setNote(a.reviewer_note || ""); }}>Review</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <Modal open={!!open} onClose={() => setOpen(null)}>
        {open && <>
          <h3>{open.applicant.name}</h3>
          <p className="small muted">{open.applicant.email} · {open.listing.title}</p>
          <div className="panel" style={{ margin: "1rem 0", padding: "1rem" }}>
            <div className="small"><b>Bio:</b> {open.applicant.bio || "Not provided"}</div>
            <div className="small" style={{ marginTop: ".4rem" }}><b>Message:</b> {open.message || "—"}</div>
          </div>
          <Field label="Note to applicant (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
          {open.status === "withdrawn" ? <p className="small muted" style={{ marginTop: "1rem" }}>Withdrawn by applicant.</p> : (
            <div className="row" style={{ marginTop: "1rem" }}>
              <button className="btn ghost sm" onClick={() => set(open, "under_review")}>Under review</button>
              <button className="btn teal sm" onClick={() => set(open, "accepted")}>Accept</button>
              <button className="btn danger sm" onClick={() => set(open, "rejected")}>Reject</button>
              <button className="btn ghost sm" onClick={() => set(open, "completed")}>Mark completed</button>
            </div>
          )}
        </>}
      </Modal>
    </>
  );
}

function ProviderDash({ kind }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("overview");
  const ov = useApi(`/${kind}/overview`);
  if (ov.loading && !ov.data) return <div className="container dash"><div className="skeleton" style={{ height: 300 }} /><SkeletonGrid n={4} cls="g2" h={140} /></div>;
  if (!ov.data) return <div className="container section"><Empty title="Couldn't load dashboard" text={ov.error} /></div>;
  const d = ov.data;
  const pendingApps = d.applications.filter((a) => a.status === "submitted").length;
  const status = kind === "artisan" ? d.profile.verification.status : d.profile.verification_status;
  const isArtisan = kind === "artisan";
  const tabs = isArtisan
    ? [["overview", "Overview", "grid"], ["trainings", "Training programmes", "book"], ["apprenticeships", "Apprenticeships", "seat"], ["apps", "Applications", "file", pendingApps], ["propose", "Propose a skill", "plus"]]
    : [["overview", "Overview", "grid"], ["jobs", "Job listings", "briefcase"], ["apprenticeships", "Apprenticeships", "seat"], ["services", "Tourism services", "map"], ["apps", "Applications", "file", pendingApps]];
  return (
    <div className="container dash">
      <Sidebar value={tab} onChange={setTab} items={tabs} />
      <AnimatePresence mode="wait">
        {tab === "overview" && <Pane k="o">
          <Head title={isArtisan ? d.profile.name : d.profile.org_name} sub={isArtisan ? "Artisan / trainer dashboard" : "Employer dashboard"}><Link className="btn sm ghost" to="/profile">Edit profile</Link></Head>
          {status !== "verified" && <div className={status === "demo" ? "demo-ribbon" : "notice"} style={{ marginBottom: "1.5rem" }}><Icon name="shield" />
            {status === "pending" ? "Your profile is pending administrator verification. You can prepare listings now — they go live after approval." : status === "demo" ? "This is a demonstration account. Its listings are labelled as sample data." : "Your profile is inactive. Contact the administrator."}</div>}
          <div className="stat-grid">
            {isArtisan ? <><Stat n={d.trainings.length} label="Programmes" /><Stat n={d.apprenticeships.length} label="Apprenticeships" accent="#e1eeeb" /></>
              : <><Stat n={d.jobs.length} label="Job listings" /><Stat n={d.services.length} label="Services" accent="#e1eeeb" /></>}
            <Stat n={d.applications.length} label="Applications" accent="#fdf3dc" /><Stat n={pendingApps} label="Awaiting review" accent="#f3e3e3" />
          </div>
          <h3 style={{ margin: "2rem 0 1rem" }}>Latest applications</h3>
          <ReviewTable items={d.applications.slice(0, 5)} base={`/${kind}`} reload={ov.reload} />
        </Pane>}
        {tab === "trainings" && <Pane k="t"><ListingManager base="/artisan/trainings" kind="training" label="Training programmes" items={d.trainings} reload={ov.reload} /></Pane>}
        {tab === "apprenticeships" && <Pane k="ap"><ListingManager base={`/${kind}/apprenticeships`} kind="apprenticeship" label="Apprenticeships" items={d.apprenticeships} reload={ov.reload} /></Pane>}
        {tab === "jobs" && <Pane k="j"><ListingManager base="/employer/jobs" kind="job" label="Job listings" items={d.jobs} reload={ov.reload} /></Pane>}
        {tab === "services" && <Pane k="sv"><ListingManager base="/employer/services" kind="service" label="Tourism services" items={d.services} reload={ov.reload} /></Pane>}
        {tab === "apps" && <Pane k="a"><Head title="Applications" sub="Review applicants and update their status — they are notified automatically." /><ReviewTable items={d.applications} base={`/${kind}`} reload={ov.reload} /></Pane>}
        {tab === "propose" && <Pane k="p"><ProposeSkill region={user.region?.name} /></Pane>}
      </AnimatePresence>
    </div>
  );
}

function ProposeSkill({ region }) {
  const cats = useApi("/categories");
  const toast = useToast();
  const blank = { name: "", category_id: "", summary: "", description: "", tools_materials: "", techniques: "", source_name: "", source_url: "" };
  const [f, setF] = useState(blank);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try { const r = await api("/artisan/skills", { method: "POST", body: f }); toast(r.message); setF(blank); } catch (x) { toast(x.message, "error"); }
  };
  return (
    <>
      <Head title="Propose a traditional skill" sub={`Know a craft practised in ${region || "your region"} that isn't listed? Submit it with a source for verification.`} />
      <form className="panel form-grid" onSubmit={submit}>
        <Field label="Skill name"><input required value={f.name} onChange={up("name")} /></Field>
        <Field label="Category"><select required value={f.category_id} onChange={up("category_id")}><option value="">Select…</option>{cats.data?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Short summary" className="full"><input value={f.summary} onChange={up("summary")} maxLength={300} /></Field>
        <Field label="Description" className="full"><textarea required value={f.description} onChange={up("description")} /></Field>
        <Field label="Tools & materials"><input value={f.tools_materials} onChange={up("tools_materials")} /></Field>
        <Field label="Techniques"><input value={f.techniques} onChange={up("techniques")} /></Field>
        <Field label="Source name" hint="e.g. District handicrafts office, field research"><input value={f.source_name} onChange={up("source_name")} /></Field>
        <Field label="Source URL"><input type="url" value={f.source_url} onChange={up("source_url")} /></Field>
        <div className="full"><button className="btn">Submit for verification</button></div>
      </form>
    </>
  );
}

export function RequireAuth({ children, role }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="container section"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (role && user.role !== role) return <div className="container section"><Empty title="Access denied" text="You don't have permission to view this page." action={<Link className="btn sm" to="/">Go home</Link>} /></div>;
  return children;
}
