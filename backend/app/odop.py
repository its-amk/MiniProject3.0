"""Load the official ODOP (One District One Product) list and match it to IGOD district names."""
import json, os, re, difflib

SOURCE_NAME = "ODOP Product List v32 — DPIIT, Ministry of Commerce & Industry (19 Aug 2025)"
SOURCE_URL = "https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf"
HERE = os.path.dirname(__file__)

ALIASES = {  # (state or "*", odop name) -> IGOD name (all normalised)
    ("*", "kalburgi"): "kalaburagi", ("*", "mysore"): "mysuru", ("*", "ballary"): "ballari", ("*", "bellary"): "ballari",
    ("Maharashtra", "ahmednagar"): "ahilyanagar", ("Maharashtra", "aurangabad"): "chhatrapati sambhajinagar",
    ("Maharashtra", "osmanabad"): "dharashiv", ("*", "gurgaon"): "gurugram", ("*", "hoshangabad"): "narmadapuram",
    ("*", "allahabad"): "prayagraj", ("*", "faizabad"): "ayodhya", ("*", "tiruchi"): "tiruchirappalli",
    ("*", "tuticorin"): "thoothukudi", ("*", "ramnad"): "ramanathapuram", ("*", "kamrup m"): "kamrup metro",
    ("*", "kamrup metropolitan"): "kamrup metro", ("*", "spsr nellore"): "sri potti sriramulu nellore",
    ("*", "nellore"): "sri potti sriramulu nellore", ("*", "nilgiris"): "the nilgiris",
    ("Karnataka", "ramanagara"): "bengaluru south", ("Telangana", "warangal urban"): "hanumakonda",
    ("Telangana", "warangal rural"): "warangal", ("Gujarat", "dang"): "dangs", ("Gujarat", "mehsana"): "mahesana",
    ("Gujarat", "devbhoomi dwarka"): "devbhumi dwarka", ("*", "kadapa"): "y s r kadapa", ("*", "ysr kadapa"): "y s r kadapa",
    ("*", "anantapur"): "ananthapuramu", ("*", "ananthpuram"): "ananthapuramu",
    ("Assam", "karimganj"): "sribhumi", ("Bihar", "east champaran"): "purbi champaran",
    ("Bihar", "west champaran"): "pashchim champaran", ("Chhattisgarh", "baloda bazar"): "balodabazar bhatapara",
    ("Chhattisgarh", "balrampur"): "balrampur ramanujganj", ("Chhattisgarh", "dantewada"): "dakshin bastar dantewada",
    ("Chhattisgarh", "kanker"): "uttar bastar kanker", ("Chhattisgarh", "koriya"): "korea",
    ("Odisha", "angul"): "anugola", ("Odisha", "balasore"): "baleshwar", ("Odisha", "bargarh"): "baragada",
    ("Odisha", "cuttack"): "kataka", ("Odisha", "deogarh"): "debagada", ("Odisha", "nayagarh"): "nayagada",
    ("Odisha", "sundargarh"): "sundaragada", ("Odisha", "kandhamal"): "kandhamala", ("Odisha", "keonjhar"): "kendujhar",
    ("Odisha", "sonepur"): "subarnapur", ("Odisha", "bolangir"): "balangir", ("Odisha", "nabarangpur"): "nabarangpur",
    ("Puducherry", "mahe"): "puducherry", ("Puducherry", "yanam"): "puducherry",
    ("Punjab", "sahibzada ajit singh nagar"): "s a s nagar", ("Punjab", "mohali"): "s a s nagar",
    ("Madhya Pradesh", "narsinghpur"): "narsimhapur",
    ("*", "south andaman"): "south andamans", ("*", "nicobar"): "nicobars",
    ("*", "north middle andaman"): "north and middle andaman", ("*", "north and middle andaman"): "north and middle andaman",
    ("*", "rangareddy"): "ranga reddy", ("*", "lakhimpur kheri"): "kheri",
}

def norm(s):
    s = s.lower().replace("&", " and ")
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    s = re.sub(r"\b(district|dist)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def load_rows():
    rows = []
    for line in open(os.path.join(HERE, "data", "odop_raw.txt"), encoding="utf-8"):
        if not line.strip() or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) >= 4:
            rows.append(dict(state=parts[0], district=parts[1], product=parts[2], category=parts[3]))
    return rows

def match(rows, districts_by_state):
    """districts_by_state: {state_name: [district names]}. Returns {(state, district): [rows]}, unmatched list."""
    out, unmatched = {}, []
    state_names = {norm(s): s for s in districts_by_state}
    for r in rows:
        st = state_names.get(norm(r["state"])) or next((s for k, s in state_names.items() if norm(r["state"]) in k or k in norm(r["state"])), None)
        if not st:
            unmatched.append(r); continue
        cands = {norm(d): d for d in districts_by_state[st]}
        for d0 in districts_by_state[st]:  # also index the bracketed alt name, e.g. "Khandwa (East Nimar)"
            cands.setdefault(norm(re.sub(r"[()]", " ", d0)), d0)
        key = norm(r["district"])
        key = ALIASES.get((st, key)) or ALIASES.get(("*", key)) or key
        hit = cands.get(key)
        if not hit:
            nospace = {k.replace(" ", ""): v for k, v in cands.items()}
            hit = nospace.get(key.replace(" ", ""))
        if not hit:
            close = difflib.get_close_matches(key, list(cands), n=1, cutoff=0.82)
            hit = cands[close[0]] if close else None
        if not hit:
            unmatched.append(r); continue
        out.setdefault((st, hit), []).append(r)
    return out, unmatched


KIND = {"handicraft": "craft", "handloom": "craft", "textile": "textile", "agriculture": "agrifood",
        "food processing": "agrifood", "dairy": "agrifood", "marine": "marine", "manufacturing": "industry",
        "others": "industry", "tourism": "tourism"}

# Districts carved recently (not yet in the ODOP list) -> the district they were carved from.
PARENT = {("Andhra Pradesh", "Markapuram"): "Prakasam", ("Goa", "Kushavati"): "South Goa",
          ("Haryana", "Hansi"): "Hisar", ("Gujarat", "Vav-Tharad"): "Banas Kantha", ("Nagaland", "Meluri"): "Phek",
          ("Madhya Pradesh", "MAUGANJ"): "Rewa", ("Madhya Pradesh", "Maihar"): "Satna",
          ("Madhya Pradesh", "Pandhurna"): "Chhindwara"}


def kind_of(category):
    return KIND.get(category.strip().lower(), "industry")


def plan(districts_by_state):
    """-> {(state, district): [(row, basis, note)]} covering every district."""
    matched, _ = match(load_rows(), districts_by_state)
    out = {}
    for st, names in districts_by_state.items():
        state_rows = [r for (s2, _d), rs in matched.items() if s2 == st for r in rs]
        for d in names:
            if (st, d) in matched:
                out[(st, d)] = [(r, "direct", None) for r in matched[(st, d)]]
            elif (st, PARENT.get((st, d))) in matched:
                par = PARENT[(st, d)]
                out[(st, d)] = [(r, "parent", f"Recently carved from {par}; product listed for {par}")
                                for r in matched[(st, par)]]
            elif state_rows:
                seen, picks = set(), []
                for r in sorted(state_rows, key=lambda r: kind_of(r["category"]) != "craft"):
                    if r["product"].lower() not in seen:
                        seen.add(r["product"].lower()); picks.append(r)
                out[(st, d)] = [(r, "state", f"No district-level listing yet; listed for {r['district']}, {st}")
                                for r in picks[:4]]
    return out
