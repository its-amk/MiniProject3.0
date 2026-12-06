"""Signed-in user features: apply, track, save, notifications, recommendations."""
from datetime import date

from flask import Blueprint, g, abort, request

from ..extensions import db
from ..models import (SavedListing, Notification, TraditionalSkill, ArtisanProfile, TrainingProgram, Apprenticeship,
                      JobListing, TourismDestination)
from ..security import login_required, body, clean, notify, audit, rate_limit
from ..serializers import (skill_out, artisan_out, training_out, apprenticeship_out, job_out, destination_out,
                           PUBLIC_STATUSES)
from ..matching import recommend
from ._apps import APP_TYPES, app_types, application_out

bp = Blueprint("learner", __name__)


@bp.post("/<kind>/<int:lid>/apply")
@login_required("learner")
def apply(kind, lid):
    kind = {"trainings": "training", "apprenticeships": "apprenticeship", "jobs": "job"}.get(kind)
    if not kind:
        abort(404)
    rate_limit(f"apply:{g.user.id}", 30, 3600)
    App, Listing, fk, _ = APP_TYPES[kind]
    listing = db.session.get(Listing, lid)
    if not listing or listing.deleted_at or listing.verification_status not in PUBLIC_STATUSES:
        abort(404, "This listing is not available.")
    if listing.deadline and listing.deadline < date.today():
        abort(400, "The application deadline for this listing has passed.")
    existing = App.query.filter(getattr(App, fk) == lid, App.learner_id == g.user.id).first()
    if existing and existing.status != "withdrawn":
        abort(409, "You have already applied to this listing.")
    msg = clean((request.get_json(silent=True) or {}).get("message"), 2000)
    if existing:                                    # re-apply after withdrawing
        existing.status, existing.message, existing.reviewer_note = "submitted", msg, None
        app = existing
    else:
        app = App(learner_id=g.user.id, message=msg, **{fk: lid})
        db.session.add(app)
    owner_uid = (listing.employer.user_id if kind == "job" else
                 listing.artisan.user_id if listing.artisan else
                 listing.employer.user_id if getattr(listing, "employer", None) else None)
    notify(owner_uid, "New application", f"{g.user.name} applied for “{listing.title}”.", "/dashboard")
    notify(g.user.id, "Application submitted", f"We received your application for “{listing.title}”.",
           "/applications")
    audit("apply", kind, lid)
    db.session.commit()
    return {"ok": True, "application": application_out(kind, app),
            "message": "Application submitted. You can track its status under My Applications."}, 201


@bp.get("/me/applications")
@login_required("learner")
def my_applications():
    out = []
    for kind, (App, *_rest) in APP_TYPES.items():
        out += [application_out(kind, a) for a in App.query.filter_by(learner_id=g.user.id)]
    out.sort(key=lambda a: a["updated_at"], reverse=True)
    return {"items": out}


@bp.post("/me/applications/<kind>/<int:aid>/withdraw")
@login_required("learner")
def withdraw(kind, aid):
    App, *_ = app_types(kind)
    a = App.query.filter_by(id=aid, learner_id=g.user.id).first_or_404()
    if a.status in ("accepted", "completed", "rejected", "withdrawn"):
        abort(400, f"An application that is {a.status} cannot be withdrawn.")
    a.status = "withdrawn"
    audit("withdraw", kind + "_application", a.id)
    db.session.commit()
    return {"application": application_out(kind, a)}


# ---------------------------------------------------------------- saved ----
SAVEABLE = {"skill": (TraditionalSkill, skill_out),
            "training": (TrainingProgram, training_out), "apprenticeship": (Apprenticeship, apprenticeship_out),
            "job": (JobListing, job_out), "destination": (TourismDestination, destination_out)}


@bp.get("/me/saved")
@login_required()
def saved():
    out = []
    for s in SavedListing.query.filter_by(user_id=g.user.id).order_by(SavedListing.created_at.desc()):
        model, mapper = SAVEABLE[s.listing_type]
        obj = db.session.get(model, s.listing_id)
        if obj and obj.verification_status != "inactive" and not getattr(obj, "deleted_at", None):
            out.append({"type": s.listing_type, "saved_id": s.id, "item": mapper(obj)})
    return {"items": out, "keys": [f"{s.listing_type}:{s.listing_id}" for s in
                                   SavedListing.query.filter_by(user_id=g.user.id)]}


@bp.post("/me/saved")
@login_required()
def save():
    d = body()
    kind, lid = d.get("type"), d.get("id")
    if kind not in SAVEABLE or not db.session.get(SAVEABLE[kind][0], int(lid or 0)):
        abort(400, "Unknown item.")
    exists = SavedListing.query.filter_by(user_id=g.user.id, listing_type=kind, listing_id=int(lid)).first()
    if exists:
        db.session.delete(exists); saved_now = False
    else:
        db.session.add(SavedListing(user_id=g.user.id, listing_type=kind, listing_id=int(lid))); saved_now = True
    db.session.commit()
    return {"saved": saved_now}


# -------------------------------------------------------- notifications ----
@bp.get("/me/notifications")
@login_required()
def notifications():
    q = Notification.query.filter_by(user_id=g.user.id).order_by(Notification.created_at.desc())
    return {"items": [n.to_dict() for n in q.limit(50)],
            "unread": Notification.query.filter_by(user_id=g.user.id, is_read=False).count()}


@bp.post("/me/notifications/read")
@login_required()
def read_notifications():
    ids = (request.get_json(silent=True) or {}).get("ids")
    q = Notification.query.filter_by(user_id=g.user.id, is_read=False)
    if ids:
        q = q.filter(Notification.id.in_(ids))
    q.update({"is_read": True}, synchronize_session=False)
    db.session.commit()
    return {"ok": True}


@bp.get("/me/recommendations")
@login_required("learner")
def recommendations():
    return recommend(g.user)

