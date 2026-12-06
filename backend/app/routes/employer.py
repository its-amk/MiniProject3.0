"""Employer / tourism business dashboard endpoints."""
from flask import Blueprint, g, abort

from ..extensions import db
from ..models import JobListing, Apprenticeship, TourismService, User, Region
from ..security import login_required, body, require, audit, notify, parse_int
from ..serializers import job_out, apprenticeship_out, service_out
from ._crud import apply_fields, soft_delete, JOB_FIELDS, APPRENTICESHIP_FIELDS, SERVICE_FIELDS
from ._apps import APP_TYPES, app_types, application_out, set_status

bp = Blueprint("employer", __name__)


def _me():
    e = g.user.employer_profile
    if not e:
        abort(400, "Employer profile missing.")
    return e


def _notify_admins(title, text):
    for admin in User.query.filter_by(role="admin", is_active=True):
        notify(admin.id, title, text, "/admin")


@bp.get("/employer/overview")
@login_required("employer")
def overview():
    e = _me()
    jobs = JobListing.query.filter_by(employer_id=e.id).filter(JobListing.deleted_at.is_(None)).all()
    apprs = Apprenticeship.query.filter_by(employer_id=e.id).filter(Apprenticeship.deleted_at.is_(None)).all()
    services = TourismService.query.filter_by(employer_id=e.id).filter(TourismService.deleted_at.is_(None)).all()
    applications = []
    for kind, rows in (("job", jobs), ("apprenticeship", apprs)):
        App, _, fk, _ = APP_TYPES[kind]
        if rows:
            applications += [application_out(kind, a) for a in App.query.filter(getattr(App, fk).in_([r.id for r in rows]))]
    applications.sort(key=lambda x: x["created_at"], reverse=True)
    return {"profile": e.to_dict(), "jobs": [job_out(j, full=True) for j in jobs],
            "apprenticeships": [apprenticeship_out(a, full=True) for a in apprs],
            "services": [service_out(s) for s in services], "applications": applications}


def _region_for(d):
    rid = parse_int(d.get("region_id")) or _me().region_id
    if not rid or not db.session.get(Region, rid):
        abort(400, "Choose a region for this listing.")
    return rid


def _routes(path, Model, spec, mapper, label, required):
    def create():
        d = body(); require(d, *required)
        obj = Model(employer_id=_me().id, region_id=_region_for(d))
        apply_fields(obj, d, spec)
        db.session.add(obj); db.session.flush()
        audit("create", label, obj.id)
        _notify_admins(f"New {label} awaiting moderation", getattr(obj, "title", None) or obj.name)
        db.session.commit()
        return {"item": mapper(obj, full=True) if mapper is not service_out else mapper(obj),
                "message": "Submitted for moderation. It will go live once approved."}, 201

    def update(oid):
        obj = Model.query.filter_by(id=oid, employer_id=_me().id).filter(Model.deleted_at.is_(None)).first_or_404()
        apply_fields(obj, body(), spec)
        audit("update", label, obj.id); db.session.commit()
        return {"item": mapper(obj, full=True) if mapper is not service_out else mapper(obj),
                "message": "Updated — sent for re-moderation."}

    def delete(oid):
        obj = Model.query.filter_by(id=oid, employer_id=_me().id).first_or_404()
        soft_delete(obj); audit("delete", label, obj.id); db.session.commit()
        return {"ok": True}

    bp.add_url_rule(f"/employer/{path}", f"create_{path}", login_required("employer")(create), methods=["POST"])
    bp.add_url_rule(f"/employer/{path}/<int:oid>", f"update_{path}", login_required("employer")(update), methods=["PUT"])
    bp.add_url_rule(f"/employer/{path}/<int:oid>", f"delete_{path}", login_required("employer")(delete), methods=["DELETE"])


_routes("jobs", JobListing, JOB_FIELDS, job_out, "job", ("title", "category", "description"))
_routes("apprenticeships", Apprenticeship, APPRENTICESHIP_FIELDS, apprenticeship_out, "apprenticeship",
        ("title", "skill_id"))
_routes("services", TourismService, SERVICE_FIELDS, service_out, "tourism service", ("name", "service_type"))


@bp.put("/employer/applications/<kind>/<int:aid>")
@login_required("employer")
def review_application(kind, aid):
    if kind not in ("job", "apprenticeship"):
        abort(404)
    App, _, _, rel = app_types(kind)
    app = db.session.get(App, aid)
    if not app or getattr(app, rel).employer_id != _me().id:
        abort(404, "Application not found.")
    d = body(); require(d, "status")
    set_status(kind, app, d["status"], d.get("note"))
    return {"application": application_out(kind, app)}
