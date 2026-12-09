import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Art from "./Art";
import { PHOTOS } from "../photos";
import { Icon, TiltCard, VBadge, initials, useToast } from "./kit";
import { useAuth } from "../auth";
import { daysLeft, money } from "../hooks";
import { sceneColors, stateTheme } from "../themes";

export function SaveButton({ type, id }) {
  const { user, saved, toggleSave } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const on = saved.has(`${type}:${id}`);
  const click = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { toast("Log in to save favourites", "error"); nav("/login"); return; }
    try { const s = await toggleSave(type, id); toast(s ? "Saved to your favourites" : "Removed from favourites"); }
    catch (err) { toast(err.message, "error"); }
  };
  return (
    <motion.button whileTap={{ scale: 0.85 }} className={`save-btn ${on ? "on" : ""}`} onClick={click}
      aria-pressed={on} aria-label={on ? "Remove from saved" : "Save"}>
      <Icon name="heart" size={17} fill={on ? "currentColor" : "none"} />
    </motion.button>
  );
}

const Region = ({ r }) => r && <span><Icon name="pin" size={14} />{r.name}</span>;

export function SkillCard({ s }) {
  return (
    <TiltCard to={`/skills/${s.slug}`}>
      <div className="card-media">
        <Art motif={s.motif} accent={s.region?.accent} title={s.name} image={s.image_url} photo={PHOTOS[s.slug]} />
        <div className="badge-wrap"><VBadge status={s.verification.status} /></div>
      </div>
      <div className="card-body">
        <div className="meta"><Region r={s.region} /><span>{s.category?.name}</span></div>
        <h3>{s.name}</h3>
        <p className="muted small">{s.summary}</p>
        <div className="card-foot"><span className="link small">Explore craft <Icon name="arrow" size={15} /></span><SaveButton type="skill" id={s.id} /></div>
      </div>
    </TiltCard>
  );
}


const KIND = { training: ["training", "/training", "book"], apprenticeship: ["apprenticeship", "/apprenticeships", "seat"], job: ["job", "/jobs", "briefcase"] };
const JOB_CAT = { craft: "Craft", artisan_assistant: "Artisan assistant", workshop: "Workshop", handloom: "Handloom", tourism: "Tourism", hospitality: "Hospitality" };

export function OppCard({ o, kind, match }) {
  const [type, base, icon] = KIND[kind];
  const dl = daysLeft(o.deadline);
  return (
    <TiltCard to={`${base}/${o.id}`}>
      <div className="card-body">
        <div className="spread">
          <span className="row small" style={{ gap: ".4rem", fontWeight: 700, color: "var(--maroon)" }}>
            <Icon name={icon} size={16} /> {kind === "job" ? JOB_CAT[o.category] : o.skill?.name}
          </span>
          <VBadge status={o.verification.status} short />
        </div>
        <h3 style={{ marginTop: ".2rem" }}>{o.title}</h3>
        <p className="muted small">{o.artisan?.name || o.employer?.name}</p>
        <div className="meta">
          <Region r={o.region} />
          {o.duration && <span><Icon name="clock" size={14} />{o.duration}</span>}
          {kind === "training" && <span><Icon name="rupee" size={14} />{money(o.fee)}</span>}
          {kind === "job" && o.compensation && <span><Icon name="rupee" size={14} />{o.compensation}</span>}
          {o.seats != null && <span><Icon name="seat" size={14} />{o.seats} seats</span>}
        </div>
        {match && <div className="why">{match.reasons.map((r) => <span key={r}>✓ {r}</span>)}</div>}
        <div className="card-foot">
          <span className="small" style={{ fontWeight: 700, color: dl !== null && dl <= 7 ? "var(--maroon)" : "var(--ink-3)" }}>
            {dl === null ? "Open" : dl < 0 ? "Closed" : `Closes in ${dl} day${dl === 1 ? "" : "s"}`}
          </span>
          <SaveButton type={type} id={o.id} />
        </div>
      </div>
    </TiltCard>
  );
}

export function DestCard({ d, tall }) {
  return (
    <TiltCard to={`/tourism/${d.slug}`}>
      <div className="card-media" style={tall ? { aspectRatio: "4 / 5" } : null}>
        <Art motif={d.motif} title={d.name} image={d.image_url} photo={PHOTOS[d.slug]} colors={d.region?.state_slug ? sceneColors(stateTheme(d.region.state_slug)) : undefined} />
        <div className="badge-wrap"><VBadge status={d.verification.status} /></div>
      </div>
      <div className="card-body">
        <div className="meta"><Region r={d.region} /><span>{d.kind}</span></div>
        <h3>{d.name}</h3>
        <p className="muted small">{d.summary}</p>
        <div className="card-foot"><span className="link small">Discover <Icon name="arrow" size={15} /></span><SaveButton type="destination" id={d.id} /></div>
      </div>
    </TiltCard>
  );
}
