"""Turn models into API-friendly dicts. Keeps privacy rules in one place."""
import json
from .models import (Region, TraditionalSkill, ArtisanProfile, TrainingProgram, Apprenticeship, JobListing,
                     TourismDestination, TourismService, EmployerProfile, User)

PUBLIC_STATUSES = ("verified", "demo")
SKILL_PUBLIC_STATUSES = ("verified", "demo", "pending")   # research candidates are shown, clearly badged


def region_brief(r: Region):
    return r and {"id": r.id, "slug": r.slug, "name": r.name, "state": r.state, "district": r.district,
                  "accent": r.accent, "is_capital": r.is_capital, "featured": r.featured,
                  "state_slug": r.state_ref.slug if r.state_ref else None}


def state_brief(s):
    return s and {"id": s.id, "slug": s.slug, "name": s.name, "kind": s.kind, "capital": s.capital,
                  "capital_note": s.capital_note, "accent": s.accent, "language": s.language,
                  "quote": s.quote and {"text": s.quote, "en": s.quote_en, "by": s.quote_by},
                  "heritage_image": s.heritage_image_url and {"url": s.heritage_image_url, "credit": s.heritage_image_credit},
                  "capital_region": {"slug": s.capital_region.slug, "name": s.capital_region.name}
                  if s.capital_region else None}


def verification(o):
    return {"status": o.verification_status, "source_name": o.source_name, "source_url": o.source_url,
            "last_verified": o.last_verified.isoformat() if o.last_verified else None,
            "last_updated": o.updated_at.isoformat() if o.updated_at else None}


def skill_out(s: TraditionalSkill, full=False):
    d = {"id": s.id, "slug": s.slug, "name": s.name, "summary": s.summary, "motif": s.motif,
         "image_url": s.image_url, "gi_status": s.gi_status,
         "region": region_brief(s.region),
         "category": s.category and {"id": s.category.id, "name": s.category.name, "slug": s.category.slug},
         "verification": verification(s)}
    if full:
        d.update(description=s.description, history=s.history, tools_materials=s.tools_materials,
                 techniques=s.techniques)
    return d


def artisan_out(a: ArtisanProfile, full=False, viewer=None):
    d = {"id": a.id, "name": a.display_name, "locality": a.locality, "region": region_brief(a.region),
         "experience_years": a.experience_years, "photo_url": a.photo_url,
         "available_for_training": a.available_for_training, "availability_note": a.availability_note,
         "languages": a.languages,
         "skills": [{"id": s.id, "slug": s.slug, "name": s.name} for s in a.skills],
         "verification": verification(a)}
    if full:
        d["biography"] = a.biography
        d["portfolio"] = [p.to_dict() for p in a.portfolio]
        owner = viewer and (viewer.role == "admin" or viewer.id == a.user_id)
        if a.show_contact or owner:
            d["contact"] = {"phone": a.contact_phone, "email": a.contact_email}
        else:
            d["contact"] = None   # hidden by artisan's privacy settings → use enquiry form
        if owner:
            d["show_contact"] = a.show_contact
    return d


def employer_brief(e: EmployerProfile):
    return e and {"id": e.id, "name": e.org_name, "type": e.org_type, "status": e.verification_status}


def training_out(t: TrainingProgram, full=False):
    d = {"id": t.id, "title": t.title, "duration": t.duration,
         "fee": float(t.fee) if t.fee is not None else None, "location": t.location, "seats": t.seats,
         "deadline": t.deadline.isoformat() if t.deadline else None, "mode": t.mode,
         "skill": t.skill and {"id": t.skill.id, "slug": t.skill.slug, "name": t.skill.name, "motif": t.skill.motif},
         "artisan": t.artisan and {"id": t.artisan.id, "name": t.artisan.display_name},
         "region": region_brief(t.region), "verification": verification(t)}
    if full:
        d.update(description=t.description, eligibility=t.eligibility)
    return d


def apprenticeship_out(a: Apprenticeship, full=False):
    d = {"id": a.id, "title": a.title, "duration": a.duration, "stipend": a.stipend, "location": a.location,
         "seats": a.seats, "deadline": a.deadline.isoformat() if a.deadline else None,
         "skill": a.skill and {"id": a.skill.id, "slug": a.skill.slug, "name": a.skill.name, "motif": a.skill.motif},
         "artisan": a.artisan and {"id": a.artisan.id, "name": a.artisan.display_name},
         "employer": employer_brief(a.employer),
         "region": region_brief(a.region), "verification": verification(a)}
    if full:
        d.update(description=a.description, eligibility=a.eligibility)
    return d


def job_out(j: JobListing, full=False):
    d = {"id": j.id, "title": j.title, "category": j.category, "location": j.location,
         "compensation": j.compensation, "experience_required": j.experience_required,
         "deadline": j.deadline.isoformat() if j.deadline else None,
         "employer": employer_brief(j.employer), "region": region_brief(j.region),
         "skill": j.skill and {"id": j.skill.id, "slug": j.skill.slug, "name": j.skill.name},
         "verification": verification(j)}
    if full:
        d.update(description=j.description, required_skills=j.required_skills,
                 application_method=j.application_method)
    return d


def destination_out(t: TourismDestination, full=False):
    d = {"id": t.id, "slug": t.slug, "name": t.name, "kind": t.kind, "location": t.location,
         "summary": t.summary, "motif": t.motif, "image_url": t.image_url,
         "region": region_brief(t.region), "verification": verification(t)}
    if full:
        d.update(description=t.description, significance=t.significance, visitor_info=t.visitor_info,
                 related_skills=[skill_out(s) for s in t.related_skills if s.verification_status != "inactive"
                                 and not s.deleted_at],
                 services=[service_out(s) for s in t.services
                           if s.verification_status in PUBLIC_STATUSES and not s.deleted_at])
    return d


def service_out(s: TourismService):
    return {"id": s.id, "name": s.name, "service_type": s.service_type, "description": s.description,
            "region": region_brief(s.region), "verification": verification(s)}


def user_out(u: User):
    d = u.to_dict()
    d["region"] = region_brief(u.region)
    if u.learner_profile:
        lp = u.learner_profile.to_dict()
        try:
            lp["portfolio"] = json.loads(lp.get("portfolio") or "[]")
        except ValueError:
            lp["portfolio"] = []
        d["learner_profile"] = lp
    if u.artisan_profile:
        d["artisan_profile"] = artisan_out(u.artisan_profile, full=True, viewer=u)
    if u.employer_profile:
        e = u.employer_profile
        d["employer_profile"] = e.to_dict(region=region_brief(e.region))
    return d


def product_out(p, with_region=False):
    d = {"id": p.id, "name": p.name, "category": p.category, "kind": p.kind, "basis": p.basis,
         "basis_note": p.basis_note, "verification": verification(p)}
    if with_region:
        d["region"] = region_brief(p.region)
    return d
