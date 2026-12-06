import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../api";
import { useAuth } from "../auth";
import { timeAgo, useApi } from "../hooks";
import { Empty, Field, Icon, PageHead, Reveal, VBadge, useToast } from "../ui/kit";
import { AppTable } from "./Dashboards";
import { DistrictPicker } from "../ui/pickers";

export function Profile() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const skills = useApi("/skills?size=60");
  const lp = user.learner_profile || {};
  const ap = user.artisan_profile;
  const ep = user.employer_profile;
  const [f, setF] = useState({
    name: user.name, region_id: user.region?.id || "",
    phone: lp.phone || "", bio: lp.bio || "", experience_level: lp.experience_level || "beginner", preferred_location: lp.preferred_location || "",
    interests: (lp.interests || "").split(",").filter(Boolean), portfolio: lp.portfolio || [],
    display_name: ap?.name || "", locality: ap?.locality || "", experience_years: ap?.experience_years || 0, biography: ap?.biography || "", languages: ap?.languages || "",
    contact_phone: ap?.contact?.phone || "", contact_email: ap?.contact?.email || "", show_contact: ap?.show_contact || false,
    available_for_training: ap?.available_for_training ?? true, availability_note: ap?.availability_note || "", skill_ids: ap?.skills.map((s) => s.id) || [],
    org_name: ep?.org_name || "", org_type: ep?.org_type || "craft", description: ep?.description || "", website: ep?.website || "",
  });
  const [pf, setPf] = useState({ title: "", description: "", image_url: "" });
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const toggleIn = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const base = { name: f.name, region_id: f.region_id || null };
    const body = user.role === "learner" ? { ...base, phone: f.phone, bio: f.bio, experience_level: f.experience_level, preferred_location: f.preferred_location, interests: f.interests.join(","), portfolio: f.portfolio }
      : user.role === "artisan" ? { ...base, display_name: f.display_name, locality: f.locality, experience_years: f.experience_years, biography: f.biography, languages: f.languages, contact_phone: f.contact_phone, contact_email: f.contact_email, show_contact: f.show_contact, available_for_training: f.available_for_training, availability_note: f.availability_note, skill_ids: f.skill_ids }
      : user.role === "employer" ? { ...base, org_name: f.org_name, org_type: f.org_type, description: f.description, website: f.website } : base;
    try { await api("/auth/me", { method: "PUT", body }); await refresh(); toast("Profile saved"); } catch (x) { toast(x.message, "error"); } finally { setBusy(false); }
  };
  const addArtPortfolio = async () => {
    try { await api("/artisan/portfolio", { method: "POST", body: pf }); setPf({ title: "", description: "", image_url: "" }); await refresh(); toast("Portfolio item added"); } catch (x) { toast(x.message, "error"); }
  };
  const delArtPortfolio = async (id) => { await api(`/artisan/portfolio/${id}`, { method: "DELETE" }); await refresh(); };

  return (
    <>
      <PageHead eyebrow="Your profile" title={user.name} text={`Signed in as ${user.role}. Keep your profile current for better recommendations and trust.`} />
      <form className="container stack" style={{ paddingBottom: "4rem", maxWidth: 900 }} onSubmit={save}>
        <Reveal className="panel form-grid">
          <h3 className="full">Account</h3>
          <Field label="Full name"><input required value={f.name} onChange={up("name")} /></Field>
          <Field label="Email"><input value={user.email} disabled /></Field>
          <Field label="State & district" className="full"><DistrictPicker value={f.region_id} onChange={(v) => setF((x) => ({ ...x, region_id: v }))} /></Field>
        </Reveal>

        {user.role === "learner" && <>
          <Reveal className="panel form-grid">
            <h3 className="full">Learning preferences</h3>
            <Field label="Experience level"><select value={f.experience_level} onChange={up("experience_level")}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
            <Field label="Preferred learning location"><input value={f.preferred_location} onChange={up("preferred_location")} placeholder="e.g. Mysuru" /></Field>
            <Field label="Phone (optional, private)"><input value={f.phone} onChange={up("phone")} /></Field>
            <Field label="Short bio (shared with reviewers when you apply)" className="full"><textarea value={f.bio} onChange={up("bio")} /></Field>
            <div className="full"><label className="small" style={{ fontWeight: 700 }}>Crafts I'm interested in</label>
              <div className="row" style={{ marginTop: ".6rem" }}>{skills.data?.items.map((s) => (
                <motion.button type="button" whileTap={{ scale: 0.94 }} key={s.slug} className={`chip ${f.interests.includes(s.slug) ? "on" : ""}`} onClick={() => toggleIn("interests", s.slug)}>
                  {f.interests.includes(s.slug) && <span className="chip-bg" style={{ background: "var(--maroon)" }} />}{s.name}
                </motion.button>))}</div>
            </div>
          </Reveal>
          <Reveal className="panel">
            <h3>Skill portfolio</h3><p className="small muted" style={{ margin: ".3rem 0 1rem" }}>Record what you've made or learned.</p>
            {f.portfolio.map((p, i) => <div key={i} className="spread" style={{ padding: ".6rem 0", borderBottom: "1px dashed var(--line)" }}><div><b>{p.title}</b><div className="small muted">{p.description}</div></div><button type="button" className="btn ghost xs" onClick={() => setF({ ...f, portfolio: f.portfolio.filter((_, j) => j !== i) })}><Icon name="trash" size={14} /></button></div>)}
            <div className="form-grid" style={{ marginTop: "1rem" }}>
              <Field label="Title"><input value={pf.title} onChange={(e) => setPf({ ...pf, title: e.target.value })} /></Field>
              <Field label="Description"><input value={pf.description} onChange={(e) => setPf({ ...pf, description: e.target.value })} /></Field>
              <div className="full"><button type="button" className="btn ghost sm" disabled={!pf.title} onClick={() => { setF({ ...f, portfolio: [...f.portfolio, pf] }); setPf({ title: "", description: "", image_url: "" }); }}><Icon name="plus" size={15} />Add (then save)</button></div>
            </div>
          </Reveal>
        </>}

        {user.role === "artisan" && <>
          <Reveal className="panel form-grid">
            <div className="spread full"><h3>Artisan profile</h3><VBadge status={ap.verification.status} /></div>
            <Field label="Display name"><input value={f.display_name} onChange={up("display_name")} /></Field>
            <Field label="Locality"><input value={f.locality} onChange={up("locality")} /></Field>
            <Field label="Years of experience"><input type="number" min="0" max="80" value={f.experience_years} onChange={up("experience_years")} /></Field>
            <Field label="Languages"><input value={f.languages} onChange={up("languages")} /></Field>
            <Field label="Biography" className="full"><textarea value={f.biography} onChange={up("biography")} /></Field>
            <div className="full"><label className="small" style={{ fontWeight: 700 }}>Specialisations</label>
              <div className="row" style={{ marginTop: ".6rem" }}>{skills.data?.items.map((s) => (
                <button type="button" key={s.id} className={`chip ${f.skill_ids.includes(s.id) ? "on" : ""}`} onClick={() => toggleIn("skill_ids", s.id)}>
                  {f.skill_ids.includes(s.id) && <span className="chip-bg" style={{ background: "var(--maroon)" }} />}{s.name}</button>))}</div>
            </div>
            <div className="notice full"><Icon name="info" />Changing core details sends a verified profile back for re-verification.</div>
          </Reveal>
          <Reveal className="panel form-grid">
            <h3 className="full">Availability & privacy</h3>
            <label className="check full"><input type="checkbox" checked={f.available_for_training} onChange={up("available_for_training")} />Accepting learners</label>
            <Field label="Availability note" className="full"><input value={f.availability_note} onChange={up("availability_note")} placeholder="e.g. Weekend batches only" /></Field>
            <Field label="Contact phone"><input value={f.contact_phone} onChange={up("contact_phone")} /></Field>
            <Field label="Contact email"><input value={f.contact_email} onChange={up("contact_email")} /></Field>
          </Reveal>
          <Reveal className="panel">
            <h3>Portfolio photographs</h3>
            <div className="grid g3" style={{ margin: "1rem 0" }}>{ap.portfolio.map((p) => (
              <div key={p.id} className="panel" style={{ padding: ".8rem" }}><b className="small">{p.title}</b><div className="small muted">{p.description}</div><button type="button" className="btn ghost xs" style={{ marginTop: ".5rem" }} onClick={() => delArtPortfolio(p.id)}>Remove</button></div>))}</div>
            <div className="form-grid">
              <Field label="Title"><input value={pf.title} onChange={(e) => setPf({ ...pf, title: e.target.value })} /></Field>
              <Field label="Image URL" hint="Link to a photo of your work"><input value={pf.image_url} onChange={(e) => setPf({ ...pf, image_url: e.target.value })} /></Field>
              <Field label="Description" className="full"><input value={pf.description} onChange={(e) => setPf({ ...pf, description: e.target.value })} /></Field>
              <div className="full"><button type="button" className="btn ghost sm" disabled={!pf.title} onClick={addArtPortfolio}><Icon name="plus" size={15} />Add to portfolio</button></div>
            </div>
          </Reveal>
        </>}

        {user.role === "employer" && (
          <Reveal className="panel form-grid">
            <div className="spread full"><h3>Organisation</h3><VBadge status={ep.verification_status} /></div>
            <Field label="Organisation name"><input value={f.org_name} onChange={up("org_name")} /></Field>
            <Field label="Type"><select value={f.org_type} onChange={up("org_type")}><option value="craft">Craft business</option><option value="tourism">Tourism business</option><option value="training">Training provider</option><option value="other">Other</option></select></Field>
            <Field label="Website" className="full"><input value={f.website} onChange={up("website")} /></Field>
            <Field label="About" className="full"><textarea value={f.description} onChange={up("description")} /></Field>
          </Reveal>
        )}
        <div className="row" style={{ justifyContent: "flex-end", position: "sticky", bottom: "1rem" }}><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
      </form>
    </>
  );
}

export function Notifications() {
  const { setUnread } = useAuth();
  const n = useApi("/me/notifications");
  const nav = useNavigate();
  const markAll = async () => { await api("/me/notifications/read", { method: "POST", body: {} }); setUnread(0); n.reload(); };
  const open = async (x) => { if (!x.is_read) { await api("/me/notifications/read", { method: "POST", body: { ids: [x.id] } }); setUnread((u) => Math.max(0, u - 1)); } if (x.link) nav(x.link); else n.reload(); };
  return (
    <>
      <PageHead eyebrow="Notifications" title="What's new">
        <div style={{ marginTop: "1rem" }}><button className="btn ghost sm" onClick={markAll}>Mark all as read</button></div>
      </PageHead>
      <section className="container" style={{ paddingBottom: "4rem", maxWidth: 820 }}>
        {n.data?.items.length ? <div className="grid">{n.data.items.map((x, i) => (
          <motion.button key={x.id} onClick={() => open(x)} className="panel spread" style={{ textAlign: "left", cursor: "pointer", borderColor: x.is_read ? undefined : "var(--gold-2)", background: x.is_read ? undefined : "var(--gold-soft)" }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
            <div><b>{x.title}</b><div className="small muted">{x.body}</div></div><span className="small muted" style={{ whiteSpace: "nowrap" }}>{timeAgo(x.created_at)}</span>
          </motion.button>
        ))}</div> : <Empty title="You're all caught up" text="Updates about your applications and listings will appear here." />}
      </section>
    </>
  );
}

export function Applications() {
  const { user } = useAuth();
  const toast = useToast();
  const a = useApi(user.role === "learner" ? "/me/applications" : null);
  if (user.role !== "learner") return <div className="container section"><Empty title="Applications are managed in your dashboard" action={<Link className="btn sm" to="/dashboard">Open dashboard</Link>} /></div>;
  const withdraw = async (x) => {
    if (!window.confirm("Withdraw this application?")) return;
    try { await api(`/me/applications/${x.type}/${x.id}/withdraw`, { method: "POST" }); toast("Application withdrawn"); a.reload(); } catch (e) { toast(e.message, "error"); }
  };
  return (
    <>
      <PageHead eyebrow="Application history" title="My applications" text="Submitted → Under Review → Accepted / Rejected → Completed. You can withdraw while an application is still being reviewed." />
      <section className="container" style={{ paddingBottom: "4rem" }}>{a.data && <AppTable items={a.data.items} onWithdraw={withdraw} />}</section>
    </>
  );
}

export function Settings() {
  const { logout } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ current_password: "", new_password: "", confirm: "" });
  const save = async (e) => {
    e.preventDefault();
    if (f.new_password !== f.confirm) { toast("New passwords don't match", "error"); return; }
    try { await api("/auth/password", { method: "PUT", body: { current_password: f.current_password, new_password: f.new_password } }); toast("Password updated"); setF({ current_password: "", new_password: "", confirm: "" }); }
    catch (x) { toast(x.message, "error"); }
  };
  return (
    <>
      <PageHead eyebrow="Settings" title="Account & security" />
      <section className="container stack" style={{ paddingBottom: "4rem", maxWidth: 720 }}>
        <form className="panel form-grid" onSubmit={save}>
          <h3 className="full">Change password</h3>
          <Field label="Current password" className="full"><input type="password" required value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} /></Field>
          <Field label="New password" hint="8+ characters with letters and numbers"><input type="password" required value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} /></Field>
          <Field label="Confirm new password"><input type="password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
          <div className="full"><button className="btn sm">Update password</button></div>
        </form>
        <div className="panel spread"><div><h3>Sign out</h3><p className="small muted">End your session on this device.</p></div><button className="btn ghost sm" onClick={() => { logout(); nav("/"); }}>Log out</button></div>
        <div className="panel"><h3>Future enhancements</h3><p className="small muted" style={{ marginTop: ".4rem" }}>Email notifications, two-factor authentication and account deletion requests are planned and not yet implemented.</p></div>
      </section>
    </>
  );
}
