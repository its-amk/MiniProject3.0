import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { qs } from "../api";
import { useApi, useDebounced } from "../hooks";
import { PlaceSelect } from "../ui/pickers";
import { DestCard, OppCard, SkillCard } from "../ui/cards";
import { Chips, Empty, ErrorBox, Icon, PageHead, SkeletonGrid, Stagger, item } from "../ui/kit";

/* URL-synced filters so results are shareable and survive refresh. */
function useFilters(keys) {
  const [sp, setSp] = useSearchParams();
  const vals = Object.fromEntries(keys.map((k) => [k, sp.get(k) || ""]));
  const set = (k, v) => setSp((prev) => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); if (k === "state") n.delete("region"); n.delete("page"); return n; }, { replace: true });
  return [vals, set, sp.get("page") || "1", (p) => { const n = new URLSearchParams(sp); n.set("page", p); setSp(n); window.scrollTo({ top: 0, behavior: "smooth" }); }];
}

function SearchInput({ value, onChange, placeholder }) {
  const [v, setV] = useState(value);
  const d = useDebounced(v, 280);
  useEffect(() => { if (d !== value) onChange(d); }, [d]); // eslint-disable-line
  useEffect(() => setV(value), [value]);
  return (
    <div className="search"><Icon name="search" size={17} /><input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label="Search" /></div>
  );
}

function Place({ f, set }) {
  return (
    <>
      <PlaceSelect value={f.region} onChange={(v) => { set("region", v); set("state", ""); }} />
    </>
  );
}

function SkillSelect({ value, onChange }) {
  const s = useApi("/skills?size=60");
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Skill">
      <option value="">All skills</option>
      {s.data?.items.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
    </select>
  );
}

function Pager({ data, page, setPage }) {
  if (!data || data.total <= data.size) return null;
  const pages = Math.ceil(data.total / data.size);
  return (
    <div className="row" style={{ justifyContent: "center", marginTop: "2.5rem" }}>
      {Array.from({ length: pages }).map((_, i) => (
        <button key={i} className={`btn sm ${String(i + 1) === page ? "" : "ghost"}`} onClick={() => setPage(String(i + 1))}>{i + 1}</button>
      ))}
    </div>
  );
}

function Results({ res, render, cls = "g3", empty, page, setPage }) {
  if (res.loading && !res.data) return <SkeletonGrid cls={cls} />;
  if (res.error) return <ErrorBox error={res.error} retry={res.reload} />;
  if (!res.data?.items.length) return <Empty {...empty} />;
  return (
    <>
      <div className="small muted" style={{ marginBottom: "1rem", fontWeight: 600 }}>{res.data.total} result{res.data.total === 1 ? "" : "s"}</div>
      <Stagger key={JSON.stringify(res.data.items.map((i) => i.id))} className={`grid ${cls}`}>{res.data.items.map(render)}</Stagger>
      <Pager data={res.data} page={page} setPage={setPage} />
    </>
  );
}

const STATUS_OPTS = [{ value: "", label: "All" }, { value: "verified", label: "Verified" }, { value: "pending", label: "Pending" }, { value: "demo", label: "Sample" }];

export function Skills() {
  const [f, set, page, setPage] = useFilters(["q", "state", "region", "category", "status"]);
  const cats = useApi("/categories");
  const res = useApi(`/skills${qs({ ...f, page })}`);
  return (
    <>
      <PageHead eyebrow="Traditional skill catalogue" title={<>Crafts of <span className="serif-italic">India</span></>}
        text="Search and filter documented crafts by state and district. Each entry carries its information source, last-updated date and verification status." />
      <section className="container" style={{ paddingBottom: "4rem" }}>
        <div className="filters">
          <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Search by skill name…" />
          <Place f={f} set={set} />
          <select value={f.category} onChange={(e) => set("category", e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {cats.data?.items.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: "1.5rem" }}><Chips layoutId="skill-status" options={STATUS_OPTS} value={f.status} onChange={(v) => set("status", v)} /></div>
        <Results res={res} page={page} setPage={setPage} render={(s) => <SkillCard key={s.id} s={s} />}
          empty={{ title: "No crafts match", text: "Try a different search term or clear the filters." }} />
      </section>
    </>
  );
}


const OPP = {
  training: { path: "/trainings", eyebrow: "Training programmes", title: <>Learn a craft, <span className="serif-italic">properly</span></>,
    text: "Programmes published by artisans and trainers, approved by administrators before going live." },
  apprenticeship: { path: "/apprenticeships", eyebrow: "Apprenticeships", title: <>Learn on the <span className="serif-italic">workshop floor</span></>,
    text: "Longer, hands-on placements with artisans and craft businesses." },
  job: { path: "/jobs", eyebrow: "Employment opportunities", title: <>Craft & tourism <span className="serif-italic">work</span></>,
    text: "Moderated listings for craft workshops, handloom units, guiding and hospitality. We never auto-generate vacancies." },
};
const JOB_CATS = [{ value: "", label: "All" }, { value: "craft", label: "Craft" }, { value: "artisan_assistant", label: "Artisan assistant" },
  { value: "handloom", label: "Handloom" }, { value: "tourism", label: "Tourism" }, { value: "hospitality", label: "Hospitality" }];

export function Opportunities({ kind }) {
  const cfg = OPP[kind];
  const [f, set, page, setPage] = useFilters(["q", "state", "region", "skill", "category", "open", "mode"]);
  const res = useApi(`${cfg.path}${qs({ ...f, page })}`);
  return (
    <>
      <PageHead eyebrow={cfg.eyebrow} title={cfg.title} text={cfg.text}>
        <div className="row" style={{ marginTop: "1.4rem" }}>
          {[["training", "/training", "Training"], ["apprenticeship", "/apprenticeships", "Apprenticeships"], ["job", "/jobs", "Jobs"]].map(([k, to, l]) => (
            <Link key={k} to={to} className={`btn sm ${k === kind ? "" : "ghost"}`}>{l}</Link>
          ))}
        </div>
      </PageHead>
      <section className="container" style={{ paddingBottom: "4rem" }}>
        <div className="filters">
          <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Search titles and descriptions…" />
          <Place f={f} set={set} />
          {kind !== "job" && <SkillSelect value={f.skill} onChange={(v) => set("skill", v)} />}
          {kind === "training" && (
            <select value={f.mode} onChange={(e) => set("mode", e.target.value)} aria-label="Mode"><option value="">Any mode</option><option value="in_person">In person</option><option value="hybrid">Hybrid</option><option value="online">Online</option></select>
          )}
          <label className="check" style={{ paddingRight: "1rem" }}><input type="checkbox" checked={f.open === "1"} onChange={(e) => set("open", e.target.checked ? "1" : "")} />Open only</label>
        </div>
        {kind === "job" && <div style={{ marginBottom: "1.5rem" }}><Chips layoutId="jobcat" options={JOB_CATS} value={f.category} onChange={(v) => set("category", v)} /></div>}
        <Results res={res} page={page} setPage={setPage} cls="g3" render={(o) => <OppCard key={o.id} o={o} kind={kind} />}
          empty={{ title: "No listings right now", text: "Approved listings will appear here. Check back soon or adjust filters." }} />
      </section>
    </>
  );
}

export function Tourism() {
  const [f, set, page, setPage] = useFilters(["q", "state", "region"]);
  const res = useApi(`/destinations${qs({ ...f, page })}`);
  return (
    <>
      <PageHead eyebrow="Tourism & cultural heritage" title={<>Journeys through <span className="serif-italic">living heritage</span></>}
        text="Destinations are linked to the crafts and local services around them. Opening hours and prices are shown only when verified — please check official sources before visiting." />
      <section className="container" style={{ paddingBottom: "4rem" }}>
        <div className="spread" style={{ marginBottom: "1.5rem" }}>
          <div className="filters" style={{ margin: 0, flex: 1 }}><SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Search destinations…" /><Place f={f} set={set} /></div>
        </div>
        <Results res={res} page={page} setPage={setPage} cls="g3" render={(d) => <DestCard key={d.id} d={d} />} />
      </section>
    </>
  );
}
