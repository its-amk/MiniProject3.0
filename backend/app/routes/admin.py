"""Protected administrator endpoints. Every route requires role == 'admin'."""
import re
from datetime import date

from flask import Blueprint, g, abort, request
from sqlalchemy import func, or_

from ..extensions import db
from ..models import (User, Region, SkillCategory, TraditionalSkill, ArtisanProfile, EmployerProfile, TrainingProgram,
                      Apprenticeship, JobListing, TourismDestination, TourismService, AdminVerification, Report,
                      AuditLog)
from ..security import login_required, body, clean, require, audit, notify, parse_int, parse_date
from ..serializers import (skill_out, artisan_out, training_out, apprenticeship_out, job_out, destination_out,
                           service_out, user_out, region_brief)
from ._apps import APP_TYPES, application_out, set_status

bp = Blueprint("admin", __name__)
admin_only = login_required("admin")

ENTITIES = {
    "skill": (TraditionalSkill, lambda o: skill_out(o, full=True), lambda o: o.created_by, "name"),
    "artisan": (ArtisanProfile, lambda o: artisan_out(o, full=True, viewer=g.user), lambda o: o.user_id, "display_name"),
    "employer": (EmployerProfile, lambda o: o.to_dict(region=region_brief(o.region)), lambda o: o.user_id, "org_name"),
    "training": (TrainingProgram, lambda o: training_out(o, full=True),
                 lambda o: o.artisan.user_id if o.artisan else None, "title"),
    "apprenticeship": (Apprenticeship, lambda o: apprenticeship_out(o, full=True),
                       lambda o: (o.artisan and o.artisan.user_id) or (o.employer and o.employer.user_id), "title"),
    "job": (JobListing, lambda o: job_out(o, full=True), lambda o: o.employer.user_id if o.employer else None, "title"),
    "destination": (TourismDestination, lambda o: destination_out(o, full=True), lambda o: None, "name"),
    "service": (TourismService, service_out, lambda o: o.employer_id and db.session.get(EmployerProfile, o.employer_id).user_id, "name"),
}


def _entity(kind):
    if kind not in ENTITIES:
        abort(404, "Unknown entity type.")
    return ENTITIES[kind]


@bp.get("/admin/stats")
@admin_only
def stats():
    def by_status(model):
        rows = db.session.query(model.verification_status, func.count()).group_by(model.verification_status).all()
        return {k: v for k, v in rows}

    apps = {}
    for kind, (App, *_r) in APP_TYPES.items():
        apps[kind] = {k: v for k, v in db.session.query(App.status, func.count()).group_by(App.status).all()}
    roles = {k: v for k, v in db.session.query(User.role, func.count()).filter(User.deleted_at.is_(None))
             .group_by(User.role).all()}
    return {
        "users": roles,
        "listings": {k: by_status(v[0]) for k, v in ENTITIES.items()},
        "applications": apps,
        "pending_total": sum(v[0].query.filter_by(verification_status="pending").count() for v in ENTITIES.values()),
        "open_reports": Report.query.filter_by(status="open").count(),
        "recent_activity": [a.to_dict() | {"user": (db.session.get(User, a.user_id).name if a.user_id else None)}
                            for a in AuditLog.query.order_by(AuditLog.created_at.desc()).limit(12)],
    }


# ------------------------------------------------------------------ users --
@bp.get("/admin/users")
@admin_only
def users():
    q = User.query.filter(User.deleted_at.is_(None))
    if role := request.args.get("role"):
        q = q.filter_by(role=role)
    if term := request.args.get("q", "").strip():
        q = q.filter(or_(User.name.ilike(f"%{term}%"), User.email.ilike(f"%{term}%")))
    return {"items": [user_out(u) for u in q.order_by(User.created_at.desc()).limit(200)]}


@bp.put("/admin/users/<int:uid>")
@admin_only
def update_user(uid):
    u = db.session.get(User, uid) or abort(404)
    d = body()
    if u.id == g.user.id and d.get("is_active") is False:
        abort(400, "You cannot deactivate your own administrator account.")
    if "is_active" in d:
        u.is_active = bool(d["is_active"])
        audit("user_active" if u.is_active else "user_deactivated", "user", u.id)
    db.session.commit()
    return {"user": user_out(u)}


# ------------------------------------------------------- moderation queue --
@bp.get("/admin/queue")
@admin_only
def queue():
    status = request.args.get("status", "pending")
    kinds = [request.args["type"]] if request.args.get("type") else list(ENTITIES)
    out = []
    for kind in kinds:
        Model, mapper, _, label = _entity(kind)
        q = Model.query.filter(Model.verification_status == status)
        if hasattr(Model, "deleted_at") and status != "inactive":
            q = q.filter(Model.deleted_at.is_(None))
        for o in q.order_by(Model.updated_at.desc()).limit(100):
            out.append({"type": kind, "id": o.id, "label": getattr(o, label), "status": o.verification_status,
                        "updated_at": o.updated_at.isoformat(), "data": mapper(o)})
    out.sort(key=lambda x: x["updated_at"], reverse=True)
    return {"items": out}


@bp.post("/admin/verify/<kind>/<int:oid>")
@admin_only
def verify(kind, oid):
    Model, mapper, owner_of, label = _entity(kind)
    o = db.session.get(Model, oid) or abort(404)
    d = body(); require(d, "action")
    action = d["action"]
    new_status = {"verified": "verified", "rejected": "inactive", "deactivated": "inactive",
                  "restored": "pending", "marked_demo": "demo"}.get(action)
    if not new_status:
        abort(400, "Unknown action.")
    if action == "verified" and kind in ("skill", "destination") and not (d.get("source_url") or o.source_url
                                                                         or d.get("source_name") or o.source_name):
        abort(400, "Add a source reference before verifying catalogue information.")
    o.verification_status = new_status
    if d.get("source_name"):
        o.source_name = clean(d["source_name"], 255)
    if d.get("source_url"):
        o.source_url = clean(d["source_url"], 500)
    if action == "verified":
        o.last_verified = date.today()
    if action == "restored" and hasattr(o, "deleted_at"):
        o.deleted_at = None
    db.session.add(AdminVerification(admin_id=g.user.id, entity_type=kind, entity_id=o.id, action=action,
                                     notes=clean(d.get("notes"), 500)))
    notify(owner_of(o), f"Your {kind} was {action.replace('_', ' ')}",
           f"“{getattr(o, label)}” — {d.get('notes') or 'No notes provided.'}", "/dashboard")
    audit(f"admin_{action}", kind, o.id, d.get("notes"))
    db.session.commit()
    return {"item": mapper(o), "status": o.verification_status}


@bp.get("/admin/verifications")
@admin_only
def verification_history():
    q = AdminVerification.query.order_by(AdminVerification.created_at.desc()).limit(100)
    return {"items": [v.to_dict(admin=v.admin.name) for v in q]}


# ------------------------------------------- catalogue management (CRUD) --
def _slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:140]


CATALOGUE_TEXT = {
    "skill": ("name", "summary", "description", "history", "tools_materials", "techniques", "image_url", "motif",
              "gi_status", "source_name", "source_url"),
    "destination": ("name", "kind", "location", "summary", "description", "significance", "visitor_info",
                    "image_url", "motif", "source_name", "source_url"),
    "region": ("name", "district", "state", "tagline", "description", "accent", "source_name", "source_url"),
    "category": ("name", "description"),
    "state": ("name", "capital", "capital_note", "language", "quote", "quote_en", "quote_by",
              "heritage_image_url", "heritage_image_credit"),
}
from ..models import State  # noqa: E402
CATALOGUE_MODELS = {"skill": TraditionalSkill, "destination": TourismDestination, "region": Region,
                    "category": SkillCategory, "state": State}


def _apply_catalogue(kind, o, d):
    for f in CATALOGUE_TEXT[kind]:
        if f in d:
            setattr(o, f, clean(d[f], 5000))
    if kind in ("skill", "destination") and d.get("region_id"):
        o.region_id = parse_int(d["region_id"])
    if kind == "skill" and d.get("category_id"):
        o.category_id = parse_int(d["category_id"])
    if kind == "destination" and isinstance(d.get("related_skill_ids"), list):
        o.related_skills = TraditionalSkill.query.filter(TraditionalSkill.id.in_(d["related_skill_ids"])).all()
    if kind == "region" and o.state:
        from ..models import State
        st = State.query.filter_by(name=o.state).first()
        if st:
            o.state_id = st.id
    if hasattr(o, "verification_status") and d.get("verification_status") in ("pending", "demo"):
        o.verification_status = d["verification_status"]


@bp.post("/admin/catalogue/<kind>")
@admin_only
def catalogue_create(kind):
    Model = CATALOGUE_MODELS.get(kind) or abort(404)
    d = body(); require(d, "name")
    o = Model()
    if hasattr(o, "slug"):
        o.slug = _slug(d.get("slug") or d["name"])
        if Model.query.filter_by(slug=o.slug).first():
            abort(409, "An item with this name already exists.")
    if kind in ("skill", "destination"):
        require(d, "region_id")
        o.verification_status = "pending"
        o.created_by = g.user.id if kind == "skill" else None
    if kind == "skill":
        require(d, "category_id")
    if kind == "region":
        require(d, "district", "state")
    _apply_catalogue(kind, o, d)
    db.session.add(o); db.session.flush()
    audit("catalogue_create", kind, o.id)
    db.session.commit()
    return {"item": o.to_dict()}, 201


@bp.put("/admin/catalogue/<kind>/<int:oid>")
@admin_only
def catalogue_update(kind, oid):
    Model = CATALOGUE_MODELS.get(kind) or abort(404)
    o = db.session.get(Model, oid) or abort(404)
    _apply_catalogue(kind, o, body())
    audit("catalogue_update", kind, o.id)
    db.session.commit()
    return {"item": o.to_dict()}


@bp.get("/admin/catalogue/<kind>")
@admin_only
def catalogue_list(kind):
    Model = CATALOGUE_MODELS.get(kind) or abort(404)
    return {"items": [o.to_dict() for o in Model.query.order_by(Model.id).all()]}


# ------------------------------------------------- reports / applications --
@bp.get("/admin/reports")
@admin_only
def reports():
    q = Report.query.order_by(Report.status, Report.created_at.desc())
    return {"items": [r.to_dict(reporter=r.reporter.name if r.reporter else None) for r in q.limit(200)]}


@bp.put("/admin/reports/<int:rid>")
@admin_only
def resolve_report(rid):
    r = db.session.get(Report, rid) or abort(404)
    d = body()
    if d.get("status") not in ("resolved", "dismissed", "open"):
        abort(400, "Invalid status.")
    r.status, r.resolved_by = d["status"], g.user.id
    audit("report_" + d["status"], "report", r.id)
    db.session.commit()
    return {"item": r.to_dict()}


@bp.get("/admin/applications")
@admin_only
def all_applications():
    out = []
    for kind, (App, *_r) in APP_TYPES.items():
        out += [application_out(kind, a) for a in App.query.order_by(App.created_at.desc()).limit(200)]
    out.sort(key=lambda a: a["created_at"], reverse=True)
    return {"items": out}


@bp.get("/admin/audit")
@admin_only
def audit_logs():
    q = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(300)
    names = {u.id: u.name for u in User.query.all()}
    return {"items": [a.to_dict() | {"user": names.get(a.user_id)} for a in q]}

