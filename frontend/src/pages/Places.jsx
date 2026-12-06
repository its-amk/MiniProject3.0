/* The three places the portal covers: Mysuru, Salem and Dhanbad. */
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useApi } from "../hooks";
import Journey from "../ui/Journey";
import { Icon, Reveal, SkeletonGrid, ease } from "../ui/kit";
import { SplitText } from "../ui/motion";
import { PlaceDoors, byPlaceOrder } from "./Home";

const WHY = [
  ["Mysuru", "Karnataka", "A former royal capital where court patronage shaped silk weaving, rosewood inlay, Ganjifa cards and Mysore painting — set among palaces and the Chamundi Hills."],
  ["Salem", "Tamil Nadu", "A handloom and silver town: venpattu silk, Salem handloom fabric, kolusu anklets and Thammampatti wood carving, with Yercaud Hills and Sankagiri Fort nearby."],
  ["Dhanbad", "Jharkhand", "The coal capital of India, where terracotta, bamboo and metal crafts survive alongside Maithon and Panchet dams, Topchanchi Lake and Bhatinda Falls."],
];

export default function Places() {
  const states = useApi("/states");
  const regions = useApi("/regions?counts=1");
  const dest = useApi("/destinations?size=60");
  const places = useMemo(() => [...(regions.data?.items || [])].sort(byPlaceOrder), [regions.data]);
  return (
    <>
      <section className="page-hero container">
        <nav className="crumbs"><Link to="/">Home</Link> / <span>Places</span></nav>
        <span className="eyebrow">Three districts · three states</span>
        <h1 style={{ marginTop: ".8rem" }}><SplitText text="Three places, three living traditions" /></h1>
        <p className="lead muted" style={{ maxWidth: 720, marginTop: "1rem" }}>The portal focuses deeply on three districts rather than thinly on many — so every craft, place and opportunity can be checked against a source.</p>
      </section>
      <section className="container section" style={{ paddingTop: "1rem" }}>
        {regions.loading ? <SkeletonGrid n={3} h={460} /> : <PlaceDoors places={places} dest={dest.data?.items || []} />}
      </section>
      <section className="container section" style={{ paddingTop: 0 }}>
        <div className="why-grid">
          {WHY.map(([name, state, text], i) => (
            <motion.div key={name} className="why-card" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease, delay: i * 0.1 }}>
              <span className="eyebrow">{state}</span><h3>{name}</h3><p className="muted">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>
      <section className="container section" style={{ paddingTop: 0 }}>
        <Reveal><span className="eyebrow">On the map</span></Reveal>
        <h2 style={{ margin: ".6rem 0 1.6rem" }}><SplitText text="Fly between them" inView /></h2>
        <div className="map-stage">{states.loading || regions.loading ? <div className="skeleton" style={{ height: 460 }} /> : <Journey states={states.data?.items || []} places={places} />}</div>
        <p className="small muted" style={{ marginTop: "1rem" }}>District boundaries: <a className="link" href="https://igod.gov.in/sg/district/states" target="_blank" rel="noreferrer">Integrated Government Online Directory ↗</a> <Icon name="info" size={13} /></p>
      </section>
    </>
  );
}
