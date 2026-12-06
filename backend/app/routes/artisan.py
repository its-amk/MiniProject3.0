"""Artisan / trainer dashboard endpoints."""
from flask import Blueprint, g, abort

from ..extensions import db
from ..models import (ArtisanPortfolio, TrainingProgram, Apprenticeship, TraditionalSkill, SkillCategory,
                      User)
from ..security import login_required, body, clean, require, audit, notify
from ..serializers import training_out, apprenticeship_out, artisan_out, skill_out
from ._crud import apply_fields, soft_delete, TRAINING_FIELDS, APPRENTICESHIP_FIELDS
from ._apps import APP_TYPES, app_types, application_out, set_status
import re

bp = Blueprint("artisan", __name__)


def _me():
    a = g.user.artisan_profile
    if not a:
        abort(400, "Artisan profile missing.")
    return a


def _notify_admins(title, text):
    for admin in User.query.filter_by(role="admin", is_active=True):
        notify(admin.id, title, text, "/admin")


@bp.get("/artisan/overview")
@login_required("artisan")
def overview():
    a = _me()
    trainings = TrainingProgram.query.filter_by(artisan_id=a.id).filter(TrainingProgram.deleted_at.is_(None)).all()
    apps = Apprenticeship.query.filter_by(artisan_id=a.id).filter(Apprenticeship.deleted_at.is_(None)).all()
    applications = []
    for kind in ("training", "apprenticeship"):
        App, Listing, fk, _ = APP_TYPES[kind]
        ids = [t.id for t in (trainings if kind == "training" else apps)]
        if ids:
            applications += [application_out(kind, x) for x in App.query.filter(getattr(App, fk).in_(ids))]
    applications.sort(key=lambda x: x["created_at"], reverse=True)
    return {"profile": artisan_out(a, full=True, viewer=g.user),
            "trainings": [training_out(t, full=True) for t in trainings],
            "apprenticeships": [apprenticeship_out(x, full=True) for x in apps],
            "applications": applications}


# -------------------------------------------------------------- portfolio --
@bp.post("/artisan/portfolio")
@login_required("artisan")
def add_portfolio():
    d = body(); require(d, "title")
    p = ArtisanPortfolio(artisan_id=_me().id, title=clean(d["title"], 150),
                         description=clean(d.get("description"), 500), image_url=clean(d.get("image_url"), 500))
    db.session.add(p); db.session.commit()
    return {"item": p.to_dict()}, 201


@bp.delete("/artisan/portfolio/<int:pid>")
@login_required("artisan")
def del_portfolio(pid):
    p = ArtisanPortfolio.query.filter_by(id=pid, artisan_id=_me().id).first_or_404()
    db.session.delete(p); db.session.commit()
    return {"ok": True}


# --------------------------------------------------- trainings / apprent. --
def _listing_routes(path, Model, spec, mapper, label):
    def create():
        d = body(); require(d, "title", "skill_id")
        a = _me()
        obj = Model(artisan_id=a.id, region_id=a.region_id)
        apply_fields(obj, d, spec)
        db.session.add(obj); db.session.flush()
        audit("create", label, obj.id)
        _notify_admins(f"New {label} awaiting approval", obj.title)
        db.session.commit()
        return {"item": mapper(obj, full=True),
                "message": "Submitted. It will be visible publicly after administrator approval."}, 201

    def update(oid):
        obj = Model.query.filter_by(id=oid, artisan_id=_me().id).filter(Model.deleted_at.is_(None)).first_or_404()
        apply_fields(obj, body(), spec)
        audit("update", label, obj.id)
        db.session.commit()
        return {"item": mapper(obj, full=True), "message": "Updated — sent for re-verification."}

    def delete(oid):
        obj = Model.query.filter_by(id=oid, artisan_id=_me().id).first_or_404()
        soft_delete(obj); audit("delete", label, obj.id); db.session.commit()
        return {"ok": True}

    bp.add_url_rule(f"/artisan/{path}", f"create_{path}", login_required("artisan")(create), methods=["POST"])
    bp.add_url_rule(f"/artisan/{path}/<int:oid>", f"update_{path}", login_required("artisan")(update), methods=["PUT"])
    bp.add_url_rule(f"/artisan/{path}/<int:oid>", f"delete_{path}", login_required("artisan")(delete), methods=["DELETE"])


_listing_routes("trainings", TrainingProgram, TRAINING_FIELDS, training_out, "training")
_listing_routes("apprenticeships", Apprenticeship, APPRENTICESHIP_FIELDS, apprenticeship_out, "apprenticeship")


# ----------------------------------------------------------- applications --
@bp.put("/artisan/applications/<kind>/<int:aid>")
@login_required("artisan")
def review_application(kind, aid):
    if kind not in ("training", "apprenticeship"):
        abort(404)
    App, Listing, fk, rel = app_types(kind)
    app = db.session.get(App, aid)
    if not app or getattr(app, rel).artisan_id != _me().id:
        abort(404, "Application not found.")
    d = body(); require(d, "status")
    set_status(kind, app, d["status"], d.get("note"))
    return {"application": application_out(kind, app)}


# ---------------------------------------------- propose a new skill entry --
@bp.post("/artisan/skills")
@login_required("artisan", "admin")
def propose_skill():
    d = body(); require(d, "name", "category_id", "description")
    region_id = g.user.artisan_profile.region_id if g.user.role == "artisan" else d.get("region_id")
    if not db.session.get(SkillCategory, int(d["category_id"])):
        abort(400, "Choose a valid category.")
    slug = re.sub(r"[^a-z0-9]+", "-", d["name"].lower()).strip("-")[:140]
    if TraditionalSkill.query.filter_by(slug=slug).first():
        abort(409, "A skill with this name already exists.")
    s = TraditionalSkill(name=clean(d["name"], 150), slug=slug, region_id=region_id, category_id=int(d["category_id"]),
                         summary=clean(d.get("summary"), 300), description=clean(d["description"], 5000),
                         tools_materials=clean(d.get("tools_materials"), 2000),
                         techniques=clean(d.get("techniques"), 2000),
                         source_name=clean(d.get("source_name"), 255), source_url=clean(d.get("source_url"), 500),
                         verification_status="pending", created_by=g.user.id, motif="generic")
    db.session.add(s); db.session.flush()
    audit("propose_skill", "skill", s.id)
    _notify_admins("New skill proposed", s.name)
    db.session.commit()
    return {"item": skill_out(s, full=True), "message": "Thanks! The skill will be reviewed by an administrator."}, 201
