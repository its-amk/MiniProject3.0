"""Export a snapshot of the real API for the frontend's offline preview build.
Usage (from backend/):  python scripts/make_demo_snapshot.py ../frontend/src/demo/snapshot.json
"""
import json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import create_app
from app.config import Config
from app.seed import seed

fd, path = tempfile.mkstemp(suffix=".db"); os.close(fd)
class C(Config):
    SQLALCHEMY_DATABASE_URI = "sqlite:///" + path
    GEMINI_API_KEY = ""
app = create_app(C)
with app.app_context():
    seed(reset=True)
c = app.test_client()
get = lambda u, h=None: c.get("/api" + u, headers=h).json

snap = {"categories": get("/categories")["items"], "stats": get("/stats/public"), "states": get("/states")["items"],
        "featured": get("/regions?featured=1&counts=1")["items"], "state_detail": {}, "region_detail": {},
        "skills": {}, "trainings": {}, "apprenticeships": {}, "jobs": {}, "destinations": {}}
# ODOP products, compact: {district_slug: [[id, name, category, kind, basis, note], ...]}
snap["products"] = {}
for st in snap["states"]:
    sd = get(f"/states/{st['slug']}")
    sd.pop("products", None)          # the mock rebuilds this from snap["products"]
    snap["state_detail"][st["slug"]] = sd
    for d in sd["districts"]:
        rd = get(f"/regions/{d['slug']}")
        snap["products"][d["slug"]] = [[p["id"], p["name"], p["category"], p["kind"], p["basis"], p["basis_note"]]
                                       for p in rd["products"]]
        # full detail only for districts with crafts/places/listings; the mock builds the rest
        if any(v for k, v in d["counts"].items() if k != "products") or d["is_capital"]:
            rd.pop("products")
            snap["region_detail"][d["slug"]] = rd
for s in get("/skills?size=200")["items"]:
    snap["skills"][s["slug"]] = get(f"/skills/{s['slug']}")
for key, ep in (("trainings", "trainings"), ("apprenticeships", "apprenticeships"), ("jobs", "jobs")):
    for o in get(f"/{ep}?size=200")["items"]:
        snap[key][o["id"]] = get(f"/{ep}/{o['id']}")
for d in get("/destinations?size=200")["items"]:
    snap["destinations"][d["slug"]] = get(f"/destinations/{d['slug']}")

accounts = {"learner@demo.local": "Learner@1234", "artisan@demo.local": "Artisan@1234",
            "employer@demo.local": "Employer@1234", "admin@portal.local": "Admin@1234"}
snap["users"] = {}
for email, pw in accounts.items():
    r = c.post("/api/auth/login", json={"email": email, "password": pw}).json
    h = {"Authorization": "Bearer " + r["token"]}
    u = {"password": pw, "me": r["user"]}
    role = r["user"]["role"]
    if role == "learner":
        u["recommendations"] = get("/me/recommendations", h)
    if role in ("artisan", "employer"):
        u["overview"] = get(f"/{role}/overview", h)
    if role == "admin":
        u["admin"] = {k: get(f"/admin/{k}", h) for k in ("stats", "users", "audit", "verifications")}
        u["admin"]["queue_all"] = {s: get(f"/admin/queue?status={s}", h)["items"] for s in ("pending", "verified", "demo", "inactive")}
        u["admin"]["catalogue"] = {k: get(f"/admin/catalogue/{k}", h)["items"] for k in ("skill", "destination", "region", "category")}
    snap["users"][email] = u
os.remove(path)
out = sys.argv[1] if len(sys.argv) > 1 else "snapshot.json"
json.dump(snap, open(out, "w"), separators=(",", ":"))
print("wrote", out, os.path.getsize(out), "bytes")
