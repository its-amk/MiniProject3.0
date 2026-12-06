"""End-to-end API tests.  Run:  python -m pytest -q   (from backend/)"""
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import pytest

from app import create_app
from app.config import Config
from app.extensions import db
from app.seed import seed


@pytest.fixture()
def client():
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)

    class TestConfig(Config):
        SQLALCHEMY_DATABASE_URI = "sqlite:///" + path
        GEMINI_API_KEY = ""

    app = create_app(TestConfig)
    with app.app_context():
        seed(reset=True)
    yield app.test_client()
    os.remove(path)


def login(c, email, pw):
    r = c.post("/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.json
    return {"Authorization": "Bearer " + r.json["token"]}


def test_public_catalogue(client):
    featured = client.get("/api/regions?featured=1").json["items"]
    assert sorted(r["slug"] for r in featured) == ["dhanbad", "mysuru", "salem"]
    dhanbad_skills = client.get("/api/skills?region=dhanbad").json["items"]
    assert dhanbad_skills and all(s["verification"]["status"] == "pending" for s in dhanbad_skills)
    assert client.get("/api/skills/does-not-exist").status_code == 404


def test_registration_validation(client):
    bad = client.post("/api/auth/register", json={"name": "X", "email": "x@x.com", "password": "short", "role": "learner"})
    assert bad.status_code == 400
    admin = client.post("/api/auth/register", json={"name": "X", "email": "x@x.com", "password": "Passw0rd!", "role": "admin"})
    assert admin.status_code == 400   # no self-registered admins
    ok = client.post("/api/auth/register", json={"name": "New", "email": "new@x.com", "password": "Passw0rd1",
                                                  "role": "learner", "region_id": 2})
    assert ok.status_code == 201 and ok.json["user"]["role"] == "learner"
    dup = client.post("/api/auth/register", json={"name": "New", "email": "new@x.com", "password": "Passw0rd1",
                                                   "role": "learner"})
    assert dup.status_code == 409


def test_rbac(client):
    learner = login(client, "learner@demo.local", "Learner@1234")
    assert client.get("/api/admin/stats", headers=learner).status_code == 403
    assert client.get("/api/admin/stats").status_code == 401
    assert client.post("/api/artisan/trainings", headers=learner, json={"title": "x", "skill_id": 1}).status_code == 403


def test_training_application_flow(client):
    learner = login(client, "learner@demo.local", "Learner@1234")
    artisan = login(client, "artisan@demo.local", "Artisan@1234")
    tid = client.get("/api/trainings?skill=mysore-silk-weaving").json["items"][0]["id"]
    r = client.post(f"/api/trainings/{tid}/apply", headers=learner, json={"message": "I'd love to learn"})
    assert r.status_code == 201
    assert client.post(f"/api/trainings/{tid}/apply", headers=learner, json={}).status_code == 409
    apps = client.get("/api/artisan/overview", headers=artisan).json["applications"]
    aid = apps[0]["id"]
    r = client.put(f"/api/artisan/applications/training/{aid}", headers=artisan, json={"status": "accepted"})
    assert r.json["application"]["status"] == "accepted"
    mine = client.get("/api/me/applications", headers=learner).json["items"]
    assert mine[0]["status"] == "accepted"
    notes = client.get("/api/me/notifications", headers=learner).json
    assert notes["unread"] >= 1


def test_listing_moderation(client):
    artisan = login(client, "artisan@demo.local", "Artisan@1234")
    admin = login(client, "admin@portal.local", "Admin@1234")
    r = client.post("/api/artisan/trainings", headers=artisan,
                    json={"title": "Real Course", "skill_id": 1, "duration": "4 weeks", "seats": 5})
    assert r.status_code == 201 and r.json["item"]["verification"]["status"] == "pending"
    new_id = r.json["item"]["id"]
    assert client.get(f"/api/trainings/{new_id}").status_code == 404          # not public yet
    q = client.get("/api/admin/queue", headers=admin).json["items"]
    assert any(i["type"] == "training" and i["id"] == new_id for i in q)
    client.post(f"/api/admin/verify/training/{new_id}", headers=admin, json={"action": "verified", "notes": "ok"})
    assert client.get(f"/api/trainings/{new_id}").status_code == 200


def test_catalogue_verify_requires_source(client):
    admin = login(client, "admin@portal.local", "Admin@1234")
    sid = client.get("/api/skills/dhanbad-terracotta").json["skill"]["id"]
    r = client.post(f"/api/admin/verify/skill/{sid}", headers=admin, json={"action": "verified"})
    assert r.status_code == 400


def test_saved_and_recommendations(client):
    learner = login(client, "learner@demo.local", "Learner@1234")
    assert client.post("/api/me/saved", headers=learner, json={"type": "skill", "id": 1}).json["saved"] is True
    assert len(client.get("/api/me/saved", headers=learner).json["items"]) == 1
    rec = client.get("/api/me/recommendations", headers=learner).json
    assert rec["trainings"] and rec["trainings"][0]["match"]["reasons"]


def test_removed_features_are_gone(client):
    assert client.get("/api/artisans").status_code == 404           # no public artisan directory
    assert client.post("/api/contact", json={"name": "a", "email": "a@b.co", "message": "hi"}).status_code in (404, 405)
    r = client.get("/api/regions/mysuru").json
    assert "artisans" not in r and "artisans" not in client.get("/api/search?q=silk").json


def test_assistant_fallback(client):
    r = client.post("/api/assistant/chat", json={"message": "Where can I learn silk weaving?"})
    assert r.status_code == 200 and r.json["mode"] == "fallback" and r.json["sources"]


def test_three_places_only(client):
    states = client.get("/api/states").json["items"]
    assert sorted(s["name"] for s in states) == ["Jharkhand", "Karnataka", "Tamil Nadu"]
    regions = client.get("/api/regions").json["items"]
    assert sorted(r["slug"] for r in regions) == ["dhanbad", "mysuru", "salem"]
    for slug in ("mysuru", "salem", "dhanbad"):
        j = client.get(f"/api/regions/{slug}").json
        assert j["skills"] and j["destinations"] and j["products"]
    assert client.get("/api/regions/jaipur").status_code == 404
    s = client.get("/api/stats/public").json
    assert s["districts"] == 3 and s["districts_covered"] == 3
    salem = client.get("/api/products?region=salem").json["items"]
    assert {p["name"] for p in salem} == {"Silver Jewellery", "Salem Silk"}
