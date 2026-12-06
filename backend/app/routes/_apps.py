"""Shared logic for the three application types (training / apprenticeship / job)."""
from flask import abort

from ..extensions import db
from ..models import (TrainingApplication, ApprenticeshipApplication, JobApplication, TrainingProgram,
                      Apprenticeship, JobListing)
from ..security import notify, audit, clean

APP_TYPES = {
    "training": (TrainingApplication, TrainingProgram, "program_id", "program"),
    "apprenticeship": (ApprenticeshipApplication, Apprenticeship, "apprenticeship_id", "apprenticeship"),
    "job": (JobApplication, JobListing, "job_id", "job"),
}
REVIEWER_STATUSES = ("under_review", "accepted", "rejected", "completed")
STATUS_LABEL = {"submitted": "Submitted", "under_review": "Under Review", "accepted": "Accepted",
                "rejected": "Rejected", "completed": "Completed", "withdrawn": "Withdrawn"}


def app_types(kind):
    if kind not in APP_TYPES:
        abort(404, "Unknown application type.")
    return APP_TYPES[kind]


def application_out(kind, a):
    _, _, _, rel = APP_TYPES[kind]
    listing = getattr(a, rel)
    owner = None
    if kind == "job":
        owner = listing.employer and listing.employer.org_name
    elif listing.artisan:
        owner = listing.artisan.display_name
    elif getattr(listing, "employer", None):
        owner = listing.employer.org_name
    return {"id": a.id, "type": kind, "status": a.status, "status_label": STATUS_LABEL[a.status],
            "message": a.message, "reviewer_note": a.reviewer_note,
            "created_at": a.created_at.isoformat(), "updated_at": a.updated_at.isoformat(),
            "listing": {"id": listing.id, "title": listing.title, "owner": owner,
                        "region": listing.region.name if listing.region else None},
            "applicant": {"id": a.learner.id, "name": a.learner.name, "email": a.learner.email,
                          "experience_level": a.learner.learner_profile.experience_level
                          if a.learner.learner_profile else None,
                          "bio": a.learner.learner_profile.bio if a.learner.learner_profile else None}}


def set_status(kind, app, new_status, note=None):
    if new_status not in REVIEWER_STATUSES:
        abort(400, "Invalid status.")
    if app.status == "withdrawn":
        abort(400, "This application was withdrawn by the applicant.")
    _, Listing, fk, rel = APP_TYPES[kind]
    listing = getattr(app, rel)
    if new_status == "accepted" and getattr(listing, "seats", None):
        Model = type(app)
        accepted = Model.query.filter(getattr(Model, fk) == listing.id, Model.status.in_(("accepted", "completed"))).count()
        if accepted >= listing.seats and app.status not in ("accepted", "completed"):
            abort(409, "All seats for this listing have already been filled.")
    app.status = new_status
    app.reviewer_note = clean(note, 500)
    notify(app.learner_id, f"Application {STATUS_LABEL[new_status].lower()}",
           f"Your {kind} application for “{listing.title}” is now {STATUS_LABEL[new_status]}.", "/applications")
    audit("application_status", kind + "_application", app.id, new_status)
    db.session.commit()
