"""Transparent rules-based recommender.

Each candidate gets a score from simple, explainable rules; every rule that
fires adds a human-readable reason, which the UI shows as "Why you see this".
"""
from datetime import date

from .models import TraditionalSkill, ArtisanProfile, TrainingProgram, Apprenticeship, JobListing
from .serializers import (artisan_out, training_out, apprenticeship_out, job_out, skill_out,
                          PUBLIC_STATUSES, SKILL_PUBLIC_STATUSES)

LEVEL_RANK = {"beginner": 0, "intermediate": 1, "advanced": 2}


def _interest_ids(user):
    lp = user.learner_profile
    slugs = [s.strip() for s in (lp.interests or "").split(",") if s.strip()] if lp else []
    if not slugs:
        return set(), []
    skills = TraditionalSkill.query.filter(TraditionalSkill.slug.in_(slugs)).all()
    return {s.id for s in skills}, skills


def _score(item, user, interest_ids, *, skill_ids, region_id, location="", deadline=None, verified=False,
           min_level=None):
    score, why = 0, []
    if interest_ids & set(skill_ids):
        score += 50; why.append("Matches a skill you are interested in")
    if user.region_id and region_id == user.region_id:
        score += 25; why.append("In your selected region")
    pref = (user.learner_profile.preferred_location or "").lower() if user.learner_profile else ""
    if pref and location and pref in location.lower():
        score += 15; why.append(f"Near your preferred location ({user.learner_profile.preferred_location})")
    if verified:
        score += 10; why.append("Verified listing")
    if deadline and deadline >= date.today():
        days = (deadline - date.today()).days
        if days <= 21:
            score += 5; why.append(f"Applications close in {days} day(s)")
    if min_level is not None and user.learner_profile:
        if LEVEL_RANK.get(user.learner_profile.experience_level, 0) >= min_level:
            score += 5; why.append("Suits your experience level")
    return score, why


def recommend(user, limit=6):
    interest_ids, interest_skills = _interest_ids(user)
    out = {"trainings": [], "apprenticeships": [], "jobs": [], "skills": [],
           "based_on": {
               "interests": [s.name for s in interest_skills],
               "region": user.region.name if user.region else None,
               "experience_level": user.learner_profile.experience_level if user.learner_profile else None,
               "preferred_location": user.learner_profile.preferred_location if user.learner_profile else None}}

    def rank(rows, mapper, **kw_fn):
        scored = []
        for r in rows:
            s, why = _score(r, user, interest_ids, **kw_fn["fn"](r))
            if s > 0:
                scored.append((s, mapper(r) | {"match": {"score": s, "reasons": why}}))
        scored.sort(key=lambda x: -x[0])
        return [x[1] for x in scored[:limit]]

    live = lambda m: m.query.filter(m.verification_status.in_(PUBLIC_STATUSES))
    today = date.today()

    out["trainings"] = rank(live(TrainingProgram).filter(TrainingProgram.deleted_at.is_(None))
                            .filter((TrainingProgram.deadline.is_(None)) | (TrainingProgram.deadline >= today)),
                            training_out,
                            fn=lambda t: dict(skill_ids=[t.skill_id], region_id=t.region_id, location=t.location or "",
                                              deadline=t.deadline, verified=t.verification_status == "verified"))
    out["apprenticeships"] = rank(live(Apprenticeship).filter(Apprenticeship.deleted_at.is_(None))
                                  .filter((Apprenticeship.deadline.is_(None)) | (Apprenticeship.deadline >= today)),
                                  apprenticeship_out,
                                  fn=lambda a: dict(skill_ids=[a.skill_id], region_id=a.region_id,
                                                    location=a.location or "", deadline=a.deadline,
                                                    verified=a.verification_status == "verified", min_level=0))
    out["jobs"] = rank(live(JobListing).filter(JobListing.deleted_at.is_(None))
                       .filter((JobListing.deadline.is_(None)) | (JobListing.deadline >= today)), job_out,
                       fn=lambda j: dict(skill_ids=[j.skill_id] if j.skill_id else [], region_id=j.region_id,
                                         location=j.location or "", deadline=j.deadline,
                                         verified=j.verification_status == "verified",
                                         min_level=1 if (j.experience_required or "").lower().startswith(("1", "2", "3"))
                                         else 0))
    # skills to explore: same region, not already an interest
    if user.region_id:
        out["skills"] = [skill_out(s) | {"match": {"reasons": ["Practised in your region"]}}
                         for s in TraditionalSkill.query.filter(
                             TraditionalSkill.region_id == user.region_id,
                             TraditionalSkill.verification_status.in_(SKILL_PUBLIC_STATUSES),
                             TraditionalSkill.deleted_at.is_(None),
                             ~TraditionalSkill.id.in_(interest_ids or [0])).limit(limit)]
    return out
