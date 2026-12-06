/* In-browser mock of the Flask API, used only by `npm run build:demo`.
   Reads a snapshot exported from the real backend (scripts/make_demo_snapshot.py)
   and keeps any changes (applications, saves, new listings…) in localStorage. */
import SNAP from "./snapshot.json";
import { ApiError } from "../api";

const KEY = "hp_demo_state_v1";
const today = () => new Date().toISOString();
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
let S = load() || { saved: {}, notes: {}, apps: [], users: {}, listings: { training: [], apprenticeship: [], job: [], service: [] }, status: {}, enquiries: [], seq: 1000 };
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } };
const fail = (msg, code = 400) => { throw new ApiError(msg, code); };

const vals = (o) => Object.values(o);
const PUBLIC = ["verified", "demo"];
const withStatus = (o, type) => {
  const st = S.status[`${type}:${o.id}`];
  return st ? { ...o, verification: { ...o.verification, status: st } } : o;
};
const lists = {
  skills: () => vals(SNAP.skills).map((d) => withStatus(d.skill, "skill")),
  trainings: () => vals(SNAP.trainings).map((d) => withStatus(d.training, "training")),
  apprenticeships: () => vals(SNAP.apprenticeships).map((d) => withStatus(d.apprenticeship, "apprenticeship")),
  jobs: () => vals(SNAP.jobs).map((d) => withStatus(d.job, "job")),
  destinations: () => vals(SNAP.destinations).map((d) => withStatus(d.destination, "destination")),
};
const has = (s, q) => (s || "").toLowerCase().includes(q.toLowerCase());
const ALL_DISTRICTS = (() => {
  const seen = new Map();
  Object.values(SNAP.state_detail).forEach((sd) => sd.districts.forEach((d) => { if (!seen.has(d.slug)) seen.set(d.slug, d); }));
  return [...seen.values()];
})();
const ODOP_SRC = { status: "verified", source_name: "ODOP Product List v32 — DPIIT, Ministry of Commerce & Industry (19 Aug 2025)",
  source_url: "https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf", last_verified: null, last_updated: null };
const DBY = new Map(ALL_DISTRICTS.map((d) => [d.slug, d]));
const productsOf = (slug, withRegion) => (SNAP.products[slug] || []).map(([id, name, category, kind, basis, basis_note]) => ({
  id, name, category, kind, basis, basis_note, verification: ODOP_SRC, ...(withRegion ? { region: brief(DBY.get(slug)) } : {}) }));
const ALL_PRODUCTS = () => ALL_DISTRICTS.flatMap((d) => productsOf(d.slug, true).filter((p) => p.basis === "direct"));
const regionById = (id) => ALL_DISTRICTS.find((d) => d.id === +id) || null;
const brief = ({ counts, tagline, ...rest }) => rest;
function regionDetail(slug) {
  if (SNAP.region_detail[slug]) return { ...SNAP.region_detail[slug], products: productsOf(slug) };
  const d = ALL_DISTRICTS.find((x) => x.slug === slug);
  if (!d) fail("District not found", 404);
  const st = SNAP.states.find((x) => x.slug === d.state_slug);
  const sib = (SNAP.state_detail[d.state_slug]?.districts || []).filter((x) => x.state_slug === d.state_slug).sort((a, b) => a.name.localeCompare(b.name));
  const i = Math.max(0, sib.findIndex((x) => x.slug === slug));
  const nb = (k) => sib.length > 1 ? { slug: sib[(k + sib.length) % sib.length].slug, name: sib[(k + sib.length) % sib.length].name } : null;
  return { position: { index: i + 1, total: sib.length }, siblings: sib.map((x) => ({ slug: x.slug, name: x.name, is_capital: x.is_capital })),
    prev: nb(i - 1), next: nb(i + 1), region: { ...brief(d), tagline: d.tagline, description: null, source_name: "Integrated Government Online Directory (IGOD)", source_url: "https://igod.gov.in/sg/district/states" },
    state: st, capital_of: [], products: productsOf(slug), skills: [], destinations: [], trainings: [], jobs: [] };
}

function page(items, p) {
  const pg = Math.max(1, +p.get("page") || 1), size = Math.min(60, +p.get("size") || 24);
  return { items: items.slice((pg - 1) * size, pg * size), total: items.length, page: pg, size };
}

function filterList(name, p) {
  const statuses = name === "skills" ? ["verified", "demo", "pending"] : PUBLIC;
  let x = lists[name]().filter((o) => statuses.includes(o.verification.status));
  const q = p.get("q"), region = p.get("region"), skill = p.get("skill"), cat = p.get("category"), state = p.get("state");
  if (region) x = x.filter((o) => o.region?.slug === region);
  if (state) x = x.filter((o) => o.region?.state_slug === state);
  if (q) x = x.filter((o) => has(o.name || o.title, q) || has(o.summary, q) || has(o.locality, q));
  if (cat) x = x.filter((o) => (name === "skills" ? o.category?.slug === cat : o.category === cat));
  if (p.get("status")) x = x.filter((o) => o.verification.status === p.get("status"));
  if (skill) x = x.filter((o) => (o.skills ? o.skills.some((s) => s.slug === skill) : o.skill?.slug === skill));
  if (p.get("training") === "1") x = x.filter((o) => o.available_for_training);
  if (p.get("mode")) x = x.filter((o) => o.mode === p.get("mode"));
  if (p.get("open") === "1") x = x.filter((o) => !o.deadline || new Date(o.deadline) >= new Date(new Date().toDateString()));
  return x;
}

/* ---------------------------------------------------------- auth helpers */
const allUsers = () => ({ ...Object.fromEntries(Object.entries(SNAP.users).map(([e, u]) => [e, u])), ...S.users });
const me = (token) => {
  if (!token) return null;
  const u = allUsers()[token];
  return u ? { ...u, me: { ...u.me, ...(S.users[token]?.patch || {}) } } : null;
};
const need = (token, ...roles) => {
  const u = me(token);
  if (!u) fail("Please log in to continue.", 401);
  if (roles.length && !roles.includes(u.me.role)) fail("You do not have permission for this action.", 403);
  return u;
};
const notify = (email, title, body, link) => {
  (S.notes[email] ||= []).unshift({ id: ++S.seq, title, body, link, is_read: false, created_at: today() });
};
const LABEL = { submitted: "Submitted", under_review: "Under Review", accepted: "Accepted", rejected: "Rejected", completed: "Completed", withdrawn: "Withdrawn" };
const OWNER_EMAIL = (listing) => (listing.artisan?.name?.includes("Silk Weaver") ? "artisan@demo.local" : listing.employer?.name?.includes("Co-operative") ? "employer@demo.local" : null);

function overviewFor(email, role) {
  const base = SNAP.users[email]?.overview || { profile: me(email).me[role === "artisan" ? "artisan_profile" : "employer_profile"] || {}, trainings: [], apprenticeships: [], jobs: [], services: [], applications: [], enquiries: [] };
  const mine = (k) => S.listings[k].filter((l) => l.owner === email).map((l) => withStatus(l.data, k));
  const myListingKeys = new Set([...(base.trainings || []).map((t) => `training:${t.id}`), ...(base.apprenticeships || []).map((t) => `apprenticeship:${t.id}`),
    ...(base.jobs || []).map((t) => `job:${t.id}`), ...mine("training").map((t) => `training:${t.id}`), ...mine("job").map((t) => `job:${t.id}`), ...mine("apprenticeship").map((t) => `apprenticeship:${t.id}`)]);
  return {
    ...base,
    trainings: [...(base.trainings || []).map((t) => withStatus(t, "training")), ...mine("training")],
    apprenticeships: [...(base.apprenticeships || []), ...mine("apprenticeship")],
    jobs: [...(base.jobs || []).map((t) => withStatus(t, "job")), ...mine("job")],
    services: [...(base.services || []), ...mine("service")],
    applications: S.apps.filter((a) => myListingKeys.has(`${a.type}:${a.listing.id}`)),
  };
}

function search(q) {
  const f = (name, k = "name") => filterList(name, new URLSearchParams()).filter((o) => has(o[k] || o.title, q) || has(o.summary, q)).slice(0, 6);
  return { query: q, states: SNAP.states.filter((s) => has(s.name + " " + s.capital, q)).slice(0, 5),
    districts: ALL_DISTRICTS.filter((d) => has(d.name, q)).slice(0, 8).map(brief), products: ALL_PRODUCTS().filter((p) => has(p.name, q)).slice(0, 8), skills: f("skills"), destinations: f("destinations"), trainings: f("trainings", "title"), jobs: f("jobs", "title") };
}

function assistant(msg) {
  const terms = (msg.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !"the and for what where can how find learn want with about any are there show tell".includes(w));
  const score = (t) => terms.reduce((n, w) => n + (t.toLowerCase().split(w).length - 1), 0);
  const recs = [];
  const add = (type, items, title, text, link) => items.forEach((o) => { const sc = score(`${title(o)} ${text(o)} ${o.region?.name}`); if (sc) recs.push({ sc, type, title: title(o), text: text(o), link: link(o), status: o.verification.status }); });
  add("Skill", filterList("skills", new URLSearchParams()), (o) => o.name, (o) => o.summary, (o) => `/skills/${o.slug}`);
  add("Destination", filterList("destinations", new URLSearchParams()), (o) => o.name, (o) => o.summary, (o) => `/tourism/${o.slug}`);
  add("Training", filterList("trainings", new URLSearchParams()), (o) => o.title, (o) => `${o.skill?.name} ${o.region?.name}`, (o) => `/training/${o.id}`);
  add("Job", filterList("jobs", new URLSearchParams()), (o) => o.title, (o) => `${o.category} ${o.region?.name}`, (o) => `/jobs/${o.id}`);
  recs.sort((a, b) => b.sc - a.sc);
  const top = recs.slice(0, 8);
  const TXT = { verified: "VERIFIED", pending: "PENDING VERIFICATION", demo: "SAMPLE/DEMO DATA" };
  let answer = /apply/i.test(msg) ? "To apply: log in as a learner, open a training, apprenticeship or job listing and press “Apply”. Track progress under My Applications.\n" : "";
  answer += top.length ? "Here is what the portal currently holds:\n" + top.map((r) => `• ${r.type}: ${r.title} [${TXT[r.status]}] — ${r.text}`).join("\n")
    : answer ? "" : "I couldn't find matching records yet. Information is being collected and will be updated after local verification.";
  if (top.some((r) => r.status === "demo")) answer += "\nNote: SAMPLE/DEMO DATA items are demonstration records, not real listings.";
  return { answer, mode: "fallback", sources: top.map(({ title, type, link, status }) => ({ title, type, link, status })) };
}

const KIND = { trainings: "training", apprenticeships: "apprenticeship", jobs: "job" };
const findListing = (kind, id) => {
  const snapKey = { training: "trainings", apprenticeship: "apprenticeships", job: "jobs" }[kind];
  const s = SNAP[snapKey][id]?.[kind];
  if (s) return withStatus(s, kind);
  const l = S.listings[kind].find((x) => x.data.id === +id);
  return l && withStatus(l.data, kind);
};

/* ---------------------------------------------------------------- router */
export function handle(method, fullPath, body = {}, token) {
  const [path, query] = fullPath.split("?");
  const p = new URLSearchParams(query || "");
  const seg = path.split("/").filter(Boolean);
  const r = (x) => JSON.parse(JSON.stringify(x));
  try {
    if (method === "GET") {
      if (path === "/states") return r({ items: SNAP.states });
      if (seg[0] === "states") {
        const sd = SNAP.state_detail[seg[1]] || fail("State not found", 404);
        return r({ ...sd, products: sd.districts.flatMap((d) => productsOf(d.slug, true).filter((p) => p.basis === "direct")).sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)) });
      }
      if (path === "/products") {
        let x = p.get("region") ? productsOf(p.get("region"), true) : ALL_PRODUCTS();
        if (p.get("state")) x = x.filter((o) => o.region?.state_slug === p.get("state"));
        if (p.get("kind")) x = x.filter((o) => o.kind === p.get("kind"));
        if (p.get("q")) x = x.filter((o) => has(o.name, p.get("q")) || has(o.region?.name, p.get("q")));
        if (p.get("per_state") === "1") { const seen = new Set(); x = x.filter((o) => !seen.has(o.region.state) && seen.add(o.region.state)); return r({ items: x, total: x.length, page: 1, size: x.length }); }
        return r(page(x, p));
      }
      if (path === "/regions") {
        if (p.get("featured") === "1") return r({ items: SNAP.featured });
        let items = p.get("state") ? (SNAP.state_detail[p.get("state")]?.districts || []) : ALL_DISTRICTS;
        if (p.get("q")) items = items.filter((d) => has(d.name, p.get("q")));
        if (p.get("capital") === "1") items = items.filter((d) => d.is_capital);
        return r({ items: p.get("counts") === "1" ? items : items.map(brief) });
      }
      if (seg[0] === "regions") return r(regionDetail(seg[1]));
      if (path === "/categories") return r({ items: SNAP.categories });
      if (path === "/stats/public") return r(SNAP.stats);
      if (path === "/search") return r(search(p.get("q") || ""));
      if (lists[seg[0]] && seg.length === 1) return r(page(filterList(seg[0], p), p));
      if (seg[0] === "skills") return r(SNAP.skills[seg[1]] || fail("Skill not found", 404));
      if (seg[0] === "destinations") return r(SNAP.destinations[seg[1]] || fail("Destination not found", 404));
      if (KIND[seg[0]]) {
        const o = findListing(KIND[seg[0]], seg[1]);
        if (!o || !PUBLIC.includes(o.verification.status)) fail("Not found", 404);
        return r({ [KIND[seg[0]]]: o });
      }
      if (path === "/auth/me") return r({ user: need(token).me });
      if (path === "/me/saved") {
        const keys = S.saved[token] || [];
        const items = keys.map((k) => {
          const [type, id] = k.split(":");
          const pool = { skill: lists.skills(), training: lists.trainings(), apprenticeship: lists.apprenticeships(), job: lists.jobs(), destination: lists.destinations() }[type];
          const item = pool.find((o) => String(o.id) === id);
          return item && { type, item };
        }).filter(Boolean);
        need(token); return r({ items, keys });
      }
      if (path === "/me/notifications") { need(token); const n = S.notes[token] || []; return r({ items: n, unread: n.filter((x) => !x.is_read).length }); }
      if (path === "/me/applications") { need(token, "learner"); return r({ items: S.apps.filter((a) => a.applicant.email === token) }); }
      if (path === "/me/recommendations") { need(token, "learner"); return r(SNAP.users["learner@demo.local"].recommendations); }
      if (path === "/artisan/overview") { need(token, "artisan"); return r(overviewFor(token, "artisan")); }
      if (path === "/employer/overview") { need(token, "employer"); return r(overviewFor(token, "employer")); }
      if (seg[0] === "admin") {
        need(token, "admin");
        const A = SNAP.users["admin@portal.local"].admin;
        if (seg[1] === "stats") return r({ ...A.stats, pending_total: adminQueue("pending").length });
        if (seg[1] === "queue") { const items = adminQueue(p.get("status") || "pending"); return r({ items: p.get("type") ? items.filter((i) => i.type === p.get("type")) : items }); }
        if (seg[1] === "users") return r({ items: A.users.items.filter((u) => (!p.get("role") || u.role === p.get("role")) && (!p.get("q") || has(u.name + u.email, p.get("q")))) });
        if (seg[1] === "catalogue") return r({ items: A.catalogue[seg[2]] });
        if (seg[1] === "applications") return r({ items: S.apps });
        if (seg[1] === "audit") return r(A.audit);
        return r({ items: [] });
      }
    }
    if (method === "POST" || method === "PUT" || method === "DELETE") {
      if (path === "/auth/login") {
        const u = allUsers()[(body.email || "").toLowerCase()];
        if (!u || u.password !== body.password) fail("Incorrect email or password.", 401);
        return r({ token: body.email.toLowerCase(), user: me(body.email.toLowerCase()).me });
      }
      if (path === "/auth/register") {
        const email = (body.email || "").toLowerCase();
        if (allUsers()[email]) fail("An account with this email already exists.", 409);
        if ((body.password || "").length < 8 || !/\d/.test(body.password)) fail("Password must be at least 8 characters with letters and numbers.");
        const region = regionById(body.region_id);
        const user = { id: ++S.seq, name: body.name, email, role: body.role, is_active: true, created_at: today(), region: region || null,
          learner_profile: body.role === "learner" ? { experience_level: "beginner", interests: "", portfolio: [] } : undefined,
          artisan_profile: body.role === "artisan" ? { id: S.seq, name: body.name, skills: [], portfolio: [], verification: { status: "pending" }, contact: null, available_for_training: true, experience_years: 0, region } : undefined,
          employer_profile: body.role === "employer" ? { org_name: body.org_name, org_type: body.org_type, verification_status: "pending" } : undefined };
        S.users[email] = { password: body.password, me: user };
        notify(email, "Welcome to the portal!", "This preview stores your data only in this browser.", "/profile");
        persist(); return r({ token: email, user });
      }
      if (path === "/auth/me") {
        const u = need(token);
        const patch = { name: body.name || u.me.name };
        if (body.region_id !== undefined) patch.region = regionById(body.region_id);
        if (u.me.role === "learner") patch.learner_profile = { ...u.me.learner_profile, ...body, portfolio: body.portfolio ?? u.me.learner_profile?.portfolio };
        if (u.me.role === "employer") patch.employer_profile = { ...u.me.employer_profile, ...body };
        if (u.me.role === "artisan") patch.artisan_profile = { ...u.me.artisan_profile, name: body.display_name, locality: body.locality, biography: body.biography, show_contact: body.show_contact, available_for_training: body.available_for_training };
        S.users[token] = { ...(S.users[token] || {}), password: u.password, me: u.me, patch: { ...(S.users[token]?.patch || {}), ...patch } };
        persist(); return r({ user: me(token).me });
      }
      if (path === "/auth/password") { const u = need(token); if (u.password !== body.current_password) fail("Current password is incorrect."); S.users[token] = { ...(S.users[token] || { me: u.me }), password: body.new_password }; persist(); return { ok: true }; }
      if (path === "/me/saved") {
        need(token); const k = `${body.type}:${body.id}`; const a = (S.saved[token] ||= []);
        const i = a.indexOf(k); i >= 0 ? a.splice(i, 1) : a.push(k); persist(); return { saved: i < 0 };
      }
      if (path === "/me/notifications/read") { (S.notes[token] || []).forEach((n) => { if (!body.ids || body.ids.includes(n.id)) n.is_read = true; }); persist(); return { ok: true }; }
      if (seg[2] === "apply") {
        const u = need(token, "learner"); const kind = KIND[seg[0]]; const o = findListing(kind, seg[1]);
        if (!o) fail("This listing is not available.", 404);
        if (S.apps.some((a) => a.type === kind && a.listing.id === o.id && a.applicant.email === token && a.status !== "withdrawn")) fail("You have already applied to this listing.", 409);
        const app = { id: ++S.seq, type: kind, status: "submitted", status_label: "Submitted", message: body.message, reviewer_note: null, created_at: today(), updated_at: today(),
          listing: { id: o.id, title: o.title, owner: o.artisan?.name || o.employer?.name, region: o.region?.name },
          applicant: { id: u.me.id, name: u.me.name, email: token, experience_level: u.me.learner_profile?.experience_level, bio: u.me.learner_profile?.bio } };
        S.apps.unshift(app);
        notify(token, "Application submitted", `We received your application for “${o.title}”.`, "/applications");
        const owner = OWNER_EMAIL(o); if (owner) notify(owner, "New application", `${u.me.name} applied for “${o.title}”.`, "/dashboard");
        persist(); return r({ ok: true, application: app, message: "Application submitted. You can track its status under My Applications." });
      }
      if (seg[0] === "me" && seg[1] === "applications" && seg[4] === "withdraw") {
        const a = S.apps.find((x) => x.id === +seg[3] && x.applicant.email === token) || fail("Not found", 404);
        a.status = "withdrawn"; a.status_label = LABEL.withdrawn; a.updated_at = today(); persist(); return r({ application: a });
      }
      if ((seg[0] === "artisan" || seg[0] === "employer") && seg[1] === "applications") {
        need(token, seg[0]); const a = S.apps.find((x) => x.id === +seg[3]) || fail("Application not found.", 404);
        a.status = body.status; a.status_label = LABEL[body.status]; a.reviewer_note = body.note; a.updated_at = today();
        notify(a.applicant.email, `Application ${LABEL[body.status].toLowerCase()}`, `Your ${a.type} application for “${a.listing.title}” is now ${LABEL[body.status]}.`, "/applications");
        persist(); return r({ application: a });
      }
      if ((seg[0] === "artisan" || seg[0] === "employer") && ["trainings", "apprenticeships", "jobs", "services"].includes(seg[1])) {
        need(token, seg[0]); const kind = { trainings: "training", apprenticeships: "apprenticeship", jobs: "job", services: "service" }[seg[1]];
        if (method === "DELETE") { S.listings[kind] = S.listings[kind].filter((l) => l.data.id !== +seg[2]); S.status[`${kind}:${seg[2]}`] = "inactive"; persist(); return { ok: true }; }
        const skill = lists.skills().find((s) => s.id === +body.skill_id);
        const existing = seg[2] && S.listings[kind].find((l) => l.data.id === +seg[2]);
        const data = { ...(existing?.data || {}), ...body, id: existing?.data.id || ++S.seq, fee: body.fee === undefined ? null : +body.fee, seats: body.seats ? +body.seats : null,
          skill: skill ? { id: skill.id, slug: skill.slug, name: skill.name, motif: skill.motif } : null,
          region: (body.region_id && regionById(body.region_id)) || skill?.region || me(token).me.region, verification: { status: "pending", source_name: null } };
        if (existing) existing.data = data; else S.listings[kind].push({ owner: token, data });
        S.status[`${kind}:${data.id}`] = "pending";
        persist(); return r({ item: data, message: "Submitted. It will be visible publicly after administrator approval." });
      }
      if (seg[0] === "admin" && seg[1] === "verify") {
        need(token, "admin");
        const st = { verified: "verified", rejected: "inactive", deactivated: "inactive", restored: "pending", marked_demo: "demo" }[body.action];
        S.status[`${seg[2]}:${seg[3]}`] = st; persist(); return { status: st };
      }
      if (path === "/assistant/chat") return assistant(body.message || "");
      if (path === "/reports") return { ok: true, message: "Thanks — an administrator will review this report." };
      if (seg[0] === "admin") return { ok: true };
      if (path === "/artisan/skills") return { ok: true, message: "Thanks! The skill will be reviewed by an administrator." };
    }
    fail("This action isn't available in the offline preview. Run the full Flask app for it.", 501);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(e.message || "Preview error", 500);
  }
}

function adminQueue(status) {
  const A = SNAP.users["admin@portal.local"].admin.queue_all;
  const base = Object.values(A).flat();
  const created = Object.entries(S.listings).flatMap(([type, ls]) => ls.map((l) => ({ type, id: l.data.id, label: l.data.title || l.data.name, status: "pending", updated_at: today(), data: l.data })));
  return [...base, ...created].map((i) => ({ ...i, status: S.status[`${i.type}:${i.id}`] || i.status })).filter((i) => i.status === status);
}
