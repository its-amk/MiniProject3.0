import json
from datetime import datetime

from flask import Blueprint, g, abort, request

from ..extensions import db
from ..models import User, LearnerProfile, ArtisanProfile, EmployerProfile, Region, TraditionalSkill
from ..security import (hash_password, verify_password, issue_token, login_required, body, clean, require,
                        EMAIL_RE, password_problem, audit, rate_limit, notify, parse_int)
from ..serializers import user_out

bp = Blueprint("auth", __name__)
SELF_REGISTER_ROLES = ("learner", "artisan", "employer")   # admins are never self-registered


@bp.post("/auth/register")
def register():
    rate_limit(f"reg:{request.remote_addr}", 10, 600)
    d = body()
    require(d, "name", "email", "password", "role")
    email = d["email"].strip().lower()
    role = d["role"]
    if role not in SELF_REGISTER_ROLES:
        abort(400, "Choose learner, artisan or employer.")
    if not EMAIL_RE.match(email):
        abort(400, "Please enter a valid email address.")
    if problem := password_problem(d["password"]):
        abort(400, problem)
    if User.query.filter_by(email=email).first():
        abort(409, "An account with this email already exists.")
    region = db.session.get(Region, parse_int(d.get("region_id"))) if d.get("region_id") else None

    user = User(name=clean(d["name"], 120), email=email, password_hash=hash_password(d["password"]),
                role=role, region_id=region.id if region else None)
    db.session.add(user)
    db.session.flush()

    if role == "learner":
        db.session.add(LearnerProfile(user_id=user.id, portfolio="[]"))
    elif role == "artisan":
        if not region:
            abort(400, "Artisans must select their region.")
        db.session.add(ArtisanProfile(user_id=user.id, display_name=user.name, region_id=region.id,
                                      verification_status="pending", contact_email=email))
    elif role == "employer":
        require(d, "org_name")
        db.session.add(EmployerProfile(user_id=user.id, org_name=clean(d["org_name"], 200),
                                       org_type=d.get("org_type") if d.get("org_type") in
                                       ("craft", "tourism", "training", "other") else "craft",
                                       region_id=region.id if region else None, verification_status="pending"))
    notify(user.id, "Welcome to the portal!",
           "Complete your profile to get better recommendations." if role == "learner"
           else "Your profile is pending administrator verification.", "/profile")
    audit("register", "user", user.id, f"role={role}", user_id=user.id)
    db.session.commit()
    return {"token": issue_token(user), "user": user_out(user)}, 201


@bp.post("/auth/login")
def login():
    rate_limit(f"login:{request.remote_addr}", 15, 300)
    d = body()
    require(d, "email", "password")
    user = User.query.filter_by(email=d["email"].strip().lower()).first()
    if not user or not verify_password(user.password_hash, d["password"]):
        abort(401, "Incorrect email or password.")
    if not user.is_active or user.deleted_at:
        abort(403, "This account has been deactivated. Contact the administrator.")
    user.last_login = datetime.utcnow()
    audit("login", "user", user.id, user_id=user.id)
    db.session.commit()
    return {"token": issue_token(user), "user": user_out(user)}


@bp.get("/auth/me")
@login_required()
def me():
    return {"user": user_out(g.user)}


@bp.put("/auth/me")
@login_required()
def update_me():
    """Update the shared user fields plus the role-specific profile."""
    u, d = g.user, body()
    if "name" in d:
        u.name = clean(d["name"], 120) or u.name
    if "region_id" in d:
        u.region_id = parse_int(d["region_id"]) if d["region_id"] else None

    if u.role == "learner":
        p = u.learner_profile or LearnerProfile(user_id=u.id)
        db.session.add(p)
        for f, n in (("phone", 20), ("bio", 2000), ("preferred_location", 120), ("interests", 500)):
            if f in d:
                setattr(p, f, clean(d[f], n))
        if d.get("experience_level") in ("beginner", "intermediate", "advanced"):
            p.experience_level = d["experience_level"]
        if isinstance(d.get("portfolio"), list):
            items = [{"title": clean(i.get("title"), 120), "description": clean(i.get("description"), 400),
                      "image_url": clean(i.get("image_url"), 500)} for i in d["portfolio"][:30] if i.get("title")]
            p.portfolio = json.dumps(items)

    elif u.role == "artisan":
        a = u.artisan_profile
        changed = False
        for f, n in (("display_name", 150), ("locality", 150), ("biography", 4000), ("languages", 200),
                     ("photo_url", 500), ("contact_phone", 20), ("contact_email", 190), ("availability_note", 255)):
            if f in d:
                setattr(a, f, clean(d[f], n)); changed = True
        if "experience_years" in d:
            a.experience_years = parse_int(d["experience_years"], 0, 0, 80); changed = True
        for f in ("show_contact", "available_for_training"):
            if f in d:
                setattr(a, f, bool(d[f]))
        if "region_id" in d and d["region_id"]:
            a.region_id = parse_int(d["region_id"]); changed = True
        if isinstance(d.get("skill_ids"), list):
            a.skills = TraditionalSkill.query.filter(TraditionalSkill.id.in_(
                [parse_int(i) for i in d["skill_ids"][:12]])).all(); changed = True
        if changed and a.verification_status == "verified":
            a.verification_status = "pending"   # material edits need re-verification

    elif u.role == "employer":
        e = u.employer_profile
        for f, n in (("org_name", 200), ("description", 3000), ("website", 300)):
            if f in d:
                setattr(e, f, clean(d[f], n))
        if d.get("org_type") in ("craft", "tourism", "training", "other"):
            e.org_type = d["org_type"]
        if "region_id" in d:
            e.region_id = parse_int(d["region_id"]) if d["region_id"] else None

    audit("profile_update", "user", u.id)
    db.session.commit()
    return {"user": user_out(u)}


@bp.put("/auth/password")
@login_required()
def change_password():
    d = body()
    require(d, "current_password", "new_password")
    if not verify_password(g.user.password_hash, d["current_password"]):
        abort(400, "Current password is incorrect.")
    if problem := password_problem(d["new_password"]):
        abort(400, problem)
    g.user.password_hash = hash_password(d["new_password"])
    audit("password_change", "user", g.user.id)
    db.session.commit()
    return {"ok": True}
