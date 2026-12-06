import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api, qs } from "../api";
import { useAuth } from "../auth";
import { fmtDate, timeAgo, useApi } from "../hooks";
import { Chips, Empty, Field, Icon, Modal, SkeletonGrid, StatusBadge, VBadge, useToast } from "../ui/kit";
import { Pane, Sidebar, Stat } from "./Dashboards";
import { DistrictPicker } from "../ui/pickers";

const TYPES = ["skill", "artisan", "employer", "training", "apprenticeship", "job", "destination", "service"];
const COLORS = { verified: "#3a8a57", pending: "#d39b2a", demo: "#8a78c4", inactive: "#b44" };

export default function Admin() {
  const [tab, setTab] = useState("overview");
  const stats = useApi("/admin/stats", [tab]);
  const s = stats.data;
  return (
    <div className="container dash">
      <Sidebar value={tab} onChange={setTab} items={[
        ["overview", "Overview", "grid"], ["queue", "Moderation queue", "shield", s?.pending_total], ["users", "Users", "user"],
        ["catalogue", "Catalogue", "book"], ["apps", "Applications", "file"], ["reports", "Reports", "flag", s?.open_reports],
        ["audit", "Activity log", "clock"]]} />
      <AnimatePresence mode="wait">
        {tab === "overview" && <Pane k="o"><Overview s={s} go={setTab} /></Pane>}
        {tab === "queue" && <Pane k="q"><Queue onChange={stats.reload} /></Pane>}
        {tab === "users" && <Pane k="u"><Users /></Pane>}
        {tab === "catalogue" && <Pane k="c"><Catalogue /></Pane>}
        {tab === "apps" && <Pane k="a"><Applications /></Pane>}
        {tab === "reports" && <Pane k="r"><Reports /></Pane>}
        {tab === "audit" && <Pane k="l"><Audit /></Pane>}
      </AnimatePresence>
    </div>
  );
}

const H = ({ t, sub, children }) => <div className="spread" style={{ marginBottom: "1.5rem" }}><div><h2 style={{ fontSize: "2rem" }}>{t}</h2>{sub && <p className="muted" style={{ marginTop: ".3rem" }}>{sub}</p>}</div>{children}</div>;

function Overview({ s, go }) {
  if (!s) return <SkeletonGrid n={4} cls="g4" h={110} />;
  const users = Object.values(s.users).reduce((a, b) => a + b, 0);
  const apps = Object.values(s.applications).flatMap((x) => Object.values(x)).reduce((a, b) => a + b, 0);
  return (
    <>
      <H t="Administrator console" sub="Platform health, moderation and activity." />
      <div className="stat-grid">
        <Stat n={users} label="Users" /><Stat n={s.pending_total} label="Pending verification" accent="#fdf3dc" />
        <Stat n={apps} label="Applications" accent="#e1eeeb" /><Stat n={s.open_reports} label="Open reports" accent="#f3e3e3" />
      </div>
      <div className="grid g2" style={{ marginTop: "1.5rem", alignItems: "start" }}>
        <div className="panel">
          <h3 style={{ marginBottom: "1rem" }}>Listings by verification status</h3>
          {Object.entries(s.listings).map(([k, v]) => {
            const total = Object.values(v).reduce((a, b) => a + b, 0) || 1;
            return (
              <div key={k} style={{ marginBottom: ".9rem" }}>
                <div className="spread small" style={{ marginBottom: ".3rem" }}><b style={{ textTransform: "capitalize" }}>{k}</b><span className="muted">{Object.entries(v).map(([a, b]) => `${b} ${a}`).join(" · ") || "none"}</span></div>
                <div className="bar">{Object.entries(v).map(([st, n]) => <motion.i key={st} initial={{ width: 0 }} animate={{ width: `${(n / total) * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} style={{ background: COLORS[st] }} />)}</div>
              </div>
            );
          })}
          <div className="row small" style={{ marginTop: "1rem" }}>{Object.entries(COLORS).map(([k, c]) => <span key={k} className="row" style={{ gap: ".3rem" }}><i style={{ width: 10, height: 10, borderRadius: 3, background: c, display: "inline-block" }} />{k}</span>)}</div>
        </div>
        <div className="panel">
          <div className="spread" style={{ marginBottom: "1rem" }}><h3>Recent activity</h3><button className="btn ghost xs" onClick={() => go("audit")}>View all</button></div>
          {s.recent_activity.map((a) => (
            <div key={a.id} className="spread small" style={{ padding: ".55rem 0", borderBottom: "1px dashed var(--line)" }}>
              <span><b>{a.user || "System"}</b> · {a.action.replace(/_/g, " ")} {a.entity_type && <span className="muted">{a.entity_type} #{a.entity_id}</span>}</span>
              <span className="muted">{timeAgo(a.created_at)}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <h3 style={{ marginBottom: "1rem" }}>Users by role</h3>
          <div className="stat-grid">{Object.entries(s.users).map(([r, n]) => <div key={r}><b style={{ fontFamily: "var(--display)", fontSize: "1.8rem" }}>{n}</b><div className="small muted" style={{ textTransform: "capitalize" }}>{r}s</div></div>)}</div>
        </div>
        <div className="panel">
          <h3 style={{ marginBottom: "1rem" }}>Applications</h3>
          {Object.entries(s.applications).map(([k, v]) => <div key={k} className="spread small" style={{ padding: ".4rem 0" }}><b style={{ textTransform: "capitalize" }}>{k}</b><span className="muted">{Object.entries(v).map(([a, b]) => `${b} ${a.replace("_", " ")}`).join(" · ") || "none"}</span></div>)}
        </div>
      </div>
    </>
  );
}

function Queue({ onChange }) {
  const toast = useToast();
  const [status, setStatus] = useState("pending");
  const [type, setType] = useState("");
  const q = useApi(`/admin/queue${qs({ status, type })}`);
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ notes: "", source_name: "", source_url: "" });
  const act = async (action) => {
    try {
      await api(`/admin/verify/${sel.type}/${sel.id}`, { method: "POST", body: { action, ...form } });
      toast(`${sel.label}: ${action.replace("_", " ")}`); setSel(null); q.reload(); onChange();
    } catch (e) { toast(e.message, "error"); }
  };
  const d = sel?.data;
  return (
    <>
      <H t="Moderation queue" sub="Verify, reject, mark as sample or deactivate submissions. Catalogue items require a source before verification." />
      <div className="spread" style={{ marginBottom: "1.2rem" }}>
        <Chips layoutId="qstatus" value={status} onChange={setStatus} options={[{ value: "pending", label: "Pending" }, { value: "verified", label: "Verified" }, { value: "demo", label: "Sample" }, { value: "inactive", label: "Inactive" }]} />
        <select className="input" style={{ width: "auto" }} value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
      </div>
      {q.loading ? <SkeletonGrid n={3} cls="g1" h={60} /> : q.data?.items.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>Updated</th><th /></tr></thead>
          <tbody>{q.data.items.map((i) => (
            <tr key={i.type + i.id}><td><b>{i.label}</b></td><td style={{ textTransform: "capitalize" }}>{i.type}</td><td><VBadge status={i.status} /></td><td className="small muted">{fmtDate(i.updated_at)}</td>
              <td><button className="btn xs" onClick={() => { setSel(i); setForm({ notes: "", source_name: i.data?.verification?.source_name || i.data?.source_name || "", source_url: i.data?.verification?.source_url || i.data?.source_url || "" }); }}>Review</button></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="Queue is clear" text={`No ${status} items.`} />}
      <Modal open={!!sel} onClose={() => setSel(null)} wide>
        {sel && <>
          <div className="spread"><h3>{sel.label}</h3><VBadge status={sel.status} /></div>
          <p className="small muted" style={{ textTransform: "capitalize" }}>{sel.type} #{sel.id}</p>
          <div className="panel" style={{ margin: "1rem 0", maxHeight: 260, overflow: "auto", fontSize: ".85rem" }}>
            {["summary", "description", "biography", "eligibility", "required_skills", "duration", "location", "deadline", "org_name", "org_type"].map((k) => d?.[k] && <p key={k} style={{ marginBottom: ".5rem" }}><b style={{ textTransform: "capitalize" }}>{k.replace("_", " ")}:</b> {String(d[k])}</p>)}
            {d?.fee !== undefined && <p><b>Fee:</b> {d.fee ?? "not provided"}</p>}
            {d?.skills && <p><b>Skills:</b> {d.skills.map((x) => x.name).join(", ")}</p>}
          </div>
          <div className="form-grid">
            <Field label="Source name"><input value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} /></Field>
            <Field label="Source URL"><input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} /></Field>
            <Field label="Notes (sent to the owner)" className="full"><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </div>
          <div className="row" style={{ marginTop: "1.2rem" }}>
            <button className="btn teal sm" onClick={() => act("verified")}><Icon name="check" size={15} />Verify</button>
            <button className="btn danger sm" onClick={() => act("rejected")}>Reject</button>
            <button className="btn ghost sm" onClick={() => act("marked_demo")}>Mark as sample</button>
            {sel.status === "inactive" ? <button className="btn ghost sm" onClick={() => act("restored")}>Restore to pending</button> : <button className="btn ghost sm" onClick={() => act("deactivated")}>Deactivate</button>}
          </div>
          <p className="small muted" style={{ marginTop: ".8rem" }}>Decisions are recorded in the verification history and audit log. AI is never used to approve listings.</p>
        </>}
      </Modal>
    </>
  );
}

function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const u = useApi(`/admin/users${qs({ role, q })}`);
  const toggle = async (x) => {
    try { await api(`/admin/users/${x.id}`, { method: "PUT", body: { is_active: !x.is_active } }); toast(x.is_active ? "User deactivated" : "User reactivated"); u.reload(); }
    catch (e) { toast(e.message, "error"); }
  };
  return (
    <>
      <H t="Users" sub="Manage learners, artisans, employers and access." />
      <div className="filters"><div className="search"><Icon name="search" size={17} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" /></div>
        <select value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{["learner", "artisan", "employer", "admin"].map((r) => <option key={r}>{r}</option>)}</select></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Role</th><th>Region</th><th>Joined</th><th>Status</th><th /></tr></thead>
        <tbody>{u.data?.items.map((x) => (
          <tr key={x.id}><td><b>{x.name}</b><div className="small muted">{x.email}</div></td><td style={{ textTransform: "capitalize" }}>{x.role}</td><td>{x.region?.name || "—"}</td>
            <td className="small muted">{fmtDate(x.created_at)}</td><td>{x.is_active ? <span className="badge verified"><i />Active</span> : <span className="badge inactive"><i />Deactivated</span>}</td>
            <td>{x.id !== me.id && <button className="btn ghost xs" onClick={() => toggle(x)}>{x.is_active ? "Deactivate" : "Activate"}</button>}</td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

const CAT_FIELDS = {
  skill: [["name", "Name"], ["region_id", "District", "region"], ["category_id", "Category", "category"], ["summary", "Summary"], ["description", "Description", "textarea"], ["history", "History", "textarea"],
    ["tools_materials", "Tools & materials", "textarea"], ["techniques", "Techniques", "textarea"], ["gi_status", "GI status"], ["image_url", "Image URL (optional)"], ["source_name", "Source name"], ["source_url", "Source URL"]],
  destination: [["name", "Name"], ["region_id", "District", "region"], ["kind", "Type (palace, lake…)"], ["location", "Location"], ["motif", "Illustration (palace, hill, temple, fort, dam, lake, falls, zoo, gallery)"], ["summary", "Summary"],
    ["description", "Description", "textarea"], ["significance", "Significance", "textarea"], ["visitor_info", "Verified visitor info (optional)", "textarea"], ["image_url", "Image URL (optional)"], ["source_name", "Source name"], ["source_url", "Source URL"]],
  region: [["name", "Name"], ["district", "District"], ["state", "State"], ["tagline", "Tagline"], ["description", "Description", "textarea"], ["source_name", "Source name"], ["source_url", "Source URL"]],
  category: [["name", "Name"], ["description", "Description"]],
};

function Catalogue() {
  const toast = useToast();
  const [kind, setKind] = useState("skill");
  const list = useApi(`/admin/catalogue/${kind}`);
  const cats = useApi("/categories");
  const [edit, setEdit] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(Object.entries(edit).filter(([k]) => CAT_FIELDS[kind].some(([f]) => f === k)));
    try {
      edit.id ? await api(`/admin/catalogue/${kind}/${edit.id}`, { method: "PUT", body }) : await api(`/admin/catalogue/${kind}`, { method: "POST", body });
      toast(edit.id ? "Updated" : "Created — new catalogue items start as pending"); setEdit(null); list.reload();
    } catch (x) { toast(x.message, "error"); }
  };
  return (
    <>
      <H t="Catalogue management" sub="Regions, categories, skills and tourism destinations."><button className="btn sm" onClick={() => setEdit({})}><Icon name="plus" size={16} />Add {kind}</button></H>
      <div style={{ marginBottom: "1.2rem" }}><Chips layoutId="catk" value={kind} onChange={setKind} options={[["skill", "Skills"], ["destination", "Destinations"], ["region", "Districts"], ["category", "Categories"]].map(([k, l]) => ({ value: k, label: l }))} /></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Details</th><th>Status</th><th /></tr></thead>
        <tbody>{list.data?.items.map((x) => (
          <tr key={x.id}><td><b>{x.name}</b></td><td className="small muted">{x.summary || x.tagline || x.description?.slice(0, 80) || x.state}</td>
            <td>{x.verification_status ? <VBadge status={x.verification_status} /> : "—"}</td>
            <td><button className="btn ghost xs" onClick={() => setEdit(x)}><Icon name="edit" size={14} /></button></td></tr>
        ))}</tbody>
      </table></div>
      <Modal open={!!edit} onClose={() => setEdit(null)} wide>
        {edit && <form className="form-grid" onSubmit={save}>
          <h3 className="full">{edit.id ? "Edit" : "New"} {kind}</h3>
          {CAT_FIELDS[kind].map(([k, l, t]) => (
            <Field key={k} label={l} className={t === "textarea" ? "full" : ""}>
              {t === "textarea" ? <textarea value={edit[k] || ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                : t === "region" ? <DistrictPicker required value={edit[k] || ""} onChange={(x) => setEdit((o) => ({ ...o, [k]: x }))} />
                : t === "category" ? <select required value={edit[k] || ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })}><option value="">Select…</option>{cats.data?.items.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                : <input required={k === "name"} value={edit[k] || ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />}
            </Field>
          ))}
          <div className="full row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn ghost sm" onClick={() => setEdit(null)}>Cancel</button><button className="btn sm">Save</button></div>
          {(kind === "skill" || kind === "destination") && <p className="small muted full">To publish as verified, use the moderation queue after adding a source.</p>}
        </form>}
      </Modal>
    </>
  );
}

function Applications() {
  const a = useApi("/admin/applications");
  return (
    <>
      <H t="All applications" sub="Monitoring only — decisions are made by the listing owner." />
      {a.data?.items.length ? <div className="table-wrap"><table>
        <thead><tr><th>Applicant</th><th>Listing</th><th>Type</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{a.data.items.map((x) => <tr key={x.type + x.id}><td><b>{x.applicant.name}</b></td><td>{x.listing.title}<div className="small muted">{x.listing.owner}</div></td><td style={{ textTransform: "capitalize" }}>{x.type}</td><td><StatusBadge status={x.status} label={x.status_label} /></td><td className="small muted">{fmtDate(x.created_at)}</td></tr>)}</tbody>
      </table></div> : <Empty title="No applications yet" />}
    </>
  );
}

function Reports() {
  const toast = useToast();
  const r = useApi("/admin/reports");
  const set = async (x, status) => { try { await api(`/admin/reports/${x.id}`, { method: "PUT", body: { status } }); toast(`Report ${status}`); r.reload(); } catch (e) { toast(e.message, "error"); } };
  return (
    <>
      <H t="Reported content" sub="Use the moderation queue to deactivate a listing if a report is valid." />
      {r.data?.items.length ? <div className="grid">{r.data.items.map((x) => (
        <div key={x.id} className="panel spread"><div><b style={{ textTransform: "capitalize" }}>{x.entity_type} #{x.entity_id}</b> <span className="small muted">by {x.reporter} · {timeAgo(x.created_at)}</span><p className="small" style={{ marginTop: ".3rem" }}>{x.reason}</p></div>
          <div className="row"><span className={`badge ${x.status === "open" ? "pending" : "plain"}`}>{x.status}</span>{x.status === "open" && <><button className="btn teal xs" onClick={() => set(x, "resolved")}>Resolve</button><button className="btn ghost xs" onClick={() => set(x, "dismissed")}>Dismiss</button></>}</div></div>
      ))}</div> : <Empty title="No reports" text="Users can report inaccurate listings from any detail page." />}
    </>
  );
}


function Audit() {
  const a = useApi("/admin/audit");
  return (
    <>
      <H t="Activity log" sub="Security-relevant events: logins, registrations, edits, moderation." />
      <div className="table-wrap"><table>
        <thead><tr><th>When</th><th>User</th><th>Action</th><th>Entity</th><th>Details</th><th>IP</th></tr></thead>
        <tbody>{a.data?.items.map((x) => <tr key={x.id}><td className="small muted">{timeAgo(x.created_at)}</td><td>{x.user || "—"}</td><td><b>{x.action.replace(/_/g, " ")}</b></td><td className="small">{x.entity_type} {x.entity_id && `#${x.entity_id}`}</td><td className="small muted">{x.details}</td><td className="small muted">{x.ip_address}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
