/* Place pickers — the portal covers three places: Mysuru, Salem and Dhanbad. */
import { useApi } from "../hooks";

const ORDER = ["mysuru", "salem", "dhanbad"];
const usePlaces = () => {
  const r = useApi("/regions");
  return [...(r.data?.items || [])].sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
};

/* Filter select. `by` = "slug" for URL filters, "id" for forms. */
export function PlaceSelect({ value, onChange, by = "slug", className, required, allLabel = "All places" }) {
  const places = usePlaces();
  return (
    <select className={className} value={value || ""} required={required} onChange={(e) => onChange(e.target.value)} aria-label="Place">
      <option value="">{allLabel}</option>
      {places.map((r) => <option key={r.id} value={r[by]}>{r.name}, {r.state}</option>)}
    </select>
  );
}

/* Form field: reports the place (district) id. */
export function DistrictPicker({ value, onChange, required, className = "input" }) {
  return <PlaceSelect by="id" className={className} value={value} required={required} allLabel="Select a place…" onChange={onChange} />;
}
