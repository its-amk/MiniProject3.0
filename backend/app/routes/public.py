"""Public, read-only catalogue endpoints + reports."""
from datetime import date

from flask import Blueprint, request, abort, g
from sqlalchemy import or_, func

from ..extensions import db
from ..models import (DistrictProduct, State, Region, SkillCategory, TraditionalSkill, TrainingProgram, Apprenticeship,
                      JobListing, TourismDestination, Report, User)
from ..security import optional_user, body, clean, require, EMAIL_RE, rate_limit, login_required, notify, audit
from ..serializers import (product_out, skill_out, training_out, apprenticeship_out, job_out, destination_out,
                           region_brief, state_brief, PUBLIC_STATUSES, SKILL_PUBLIC_STATUSES)

bp = Blueprint("public", __name__)


def _page():
    try:
        page = max(1, int(request.args.get("page", 1)))
        size = min(200, max(1, int(request.args.get("size", 24))))
    except ValueError:
        page, size = 1, 24
    return page, size


def _paginate(query, mapper):
    page, size = _page()
    total = query.count()
    items = query.offset((page - 1) * size).limit(size).all()
    return {"items": [mapper(i) for i in items], "total": total, "page": page, "size": size}


def _region_filter(query, model):
    slug, state = request.args.get("region"), request.args.get("state")
    if slug or state:
        query = query.join(Region, model.region_id == Region.id)
    if slug:
        query = query.filter(Region.slug == slug)
    if state:
        query = query.join(State, Region.state_id == State.id).filter(State.slug == state)
    return query


def _live(model, statuses=PUBLIC_STATUSES):
    q = model.query.filter(model.verification_status.in_(statuses))
    if hasattr(model, "deleted_at"):
        q = q.filter(model.deleted_at.is_(None))
    return q


def _get_or_404(query, msg="Not found"):
    obj = query.first()
    if not obj:
        abort(404, msg)
    return obj


# ---------------------------------------------------------------- regions --
def _counts_by_region(statuses_map=None):
    """One grouped query per content type → {region_id: {type: n}} (fast for 780+ districts)."""
    out = {}
    specs = {"skills": (TraditionalSkill, SKILL_PUBLIC_STATUSES), "destinations": (TourismDestination, PUBLIC_STATUSES),
             "trainings": (TrainingProgram, PUBLIC_STATUSES),
             "jobs": (JobListing, PUBLIC_STATUSES)}
    for key, (model, sts) in specs.items():
        q = db.session.query(model.region_id, func.count()).filter(model.verification_status.in_(sts))
        if hasattr(model, "deleted_at"):
            q = q.filter(model.deleted_at.is_(None))
        for rid, n in q.group_by(model.region_id):
            out.setdefault(rid, {})[key] = n
    for rid, n in db.session.query(DistrictProduct.region_id, func.count()).group_by(DistrictProduct.region_id):
        out.setdefault(rid, {})["products"] = n
    crafts = db.session.query(DistrictProduct.region_id, DistrictProduct.name).filter(DistrictProduct.kind == "craft")
    for rid, name in crafts.order_by(DistrictProduct.id):
        out.setdefault(rid, {}).setdefault("lead", name)
    for rid, name in db.session.query(DistrictProduct.region_id, DistrictProduct.name).order_by(DistrictProduct.id):
        out.setdefault(rid, {}).setdefault("lead", name)
    return out


def _region_card(r, counts):
    c = counts.get(r.id, {})
    return region_brief(r) | {"tagline": r.tagline, "lead_product": c.get("lead"),
                              "counts": {k: c.get(k, 0) for k in ("products", "skills", "destinations", "trainings", "jobs")}}


@bp.get("/states")
def states():
    counts = _counts_by_region()
    per_state = {}
    for r in Region.query.with_entities(Region.id, Region.state_id).all():
        agg = per_state.setdefault(r.state_id, {"districts": 0, "products": 0, "skills": 0, "destinations": 0, "opportunities": 0})
        agg["districts"] += 1
        c = counts.get(r.id, {})
        agg["products"] += c.get("products", 0)
        agg["skills"] += c.get("skills", 0); agg["destinations"] += c.get("destinations", 0)
        agg["opportunities"] += c.get("trainings", 0) + c.get("jobs", 0)
    return {"items": [state_brief(s) | {"counts": per_state.get(s.id, {})}
                      for s in State.query.order_by(State.kind, State.name)]}


@bp.get("/states/<slug>")
def state_detail(slug):
    st = _get_or_404(State.query.filter_by(slug=slug), "State not found")
    counts = _counts_by_region()
    districts = Region.query.filter_by(state_id=st.id).order_by(Region.name).all()
    if st.capital_region and st.capital_region not in districts:
        districts.insert(0, st.capital_region)   # Punjab/Haryana → Chandigarh
    ids = [d.id for d in districts]
    return {
        "state": state_brief(st),
        "districts": [_region_card(d, counts) for d in districts],
        "products": [product_out(p, True) for p in DistrictProduct.query.filter(DistrictProduct.region_id.in_(ids),
                     DistrictProduct.basis == "direct").order_by(DistrictProduct.kind, DistrictProduct.name)],
        "skills": [skill_out(x) for x in _live(TraditionalSkill, SKILL_PUBLIC_STATUSES).filter(TraditionalSkill.region_id.in_(ids))],
        "destinations": [destination_out(x) for x in _live(TourismDestination).filter(TourismDestination.region_id.in_(ids))],
        "trainings": [training_out(x) for x in _live(TrainingProgram).filter(TrainingProgram.region_id.in_(ids)).limit(6)],
        "jobs": [job_out(x) for x in _live(JobListing).filter(JobListing.region_id.in_(ids)).limit(6)],
    }


@bp.get("/regions")
def regions():
    """Districts. Filters: state=<slug>, q=<text>, capital=1, featured=1. Lightweight unless counts=1."""
    q = Region.query
    if st := request.args.get("state"):
        q = q.join(State, Region.state_id == State.id).filter(State.slug == st)
    if term := request.args.get("q", "").strip():
        q = q.filter(Region.name.ilike(f"%{term}%"))
    if request.args.get("capital") == "1":
        q = q.filter(Region.is_capital.is_(True))
    if request.args.get("featured") == "1":
        q = q.filter(Region.featured.is_(True))
    rows = q.order_by(Region.featured.desc(), Region.name).limit(int(request.args.get("limit", 1000))).all()
    if request.args.get("counts") == "1":
        counts = _counts_by_region()
        return {"items": [_region_card(r, counts) for r in rows]}
    return {"items": [region_brief(r) for r in rows]}


@bp.get("/regions/<slug>")
def region_detail(slug):
    r = _get_or_404(Region.query.filter_by(slug=slug), "District not found")
    sib = Region.query.filter_by(state_id=r.state_id).order_by(Region.name).all() if r.state_id else [r]
    idx = next((i for i, x in enumerate(sib) if x.id == r.id), 0)
    return {
        "region": region_brief(r) | {"tagline": r.tagline, "description": r.description,
                                     "source_name": r.source_name, "source_url": r.source_url,
                                     "last_verified": r.last_verified.isoformat() if r.last_verified else None},
        "state": state_brief(r.state_ref),
        "position": {"index": idx + 1, "total": len(sib)},
        "siblings": [{"slug": x.slug, "name": x.name, "is_capital": x.is_capital} for x in sib],
        "prev": sib[idx - 1].slug and {"slug": sib[idx - 1].slug, "name": sib[idx - 1].name} if len(sib) > 1 else None,
        "next": {"slug": sib[(idx + 1) % len(sib)].slug, "name": sib[(idx + 1) % len(sib)].name} if len(sib) > 1 else None,
        "capital_of": [state_brief(s) for s in State.query.filter_by(capital_region_id=r.id)],
        "products": [product_out(p) for p in r.products.order_by(DistrictProduct.id)],
        "skills": [skill_out(s) for s in _live(TraditionalSkill, SKILL_PUBLIC_STATUSES).filter_by(region_id=r.id)],
        "destinations": [destination_out(d) for d in _live(TourismDestination).filter_by(region_id=r.id)],
        "trainings": [training_out(t) for t in _live(TrainingProgram).filter_by(region_id=r.id).limit(6)],
        "jobs": [job_out(j) for j in _live(JobListing).filter_by(region_id=r.id).limit(6)],
    }


@bp.get("/products")
def products():
    """Official ODOP products. Filters: state=<slug>, region=<slug>, kind=<craft|textile|...>, q=<text>."""
    q = DistrictProduct.query.join(Region, DistrictProduct.region_id == Region.id)
    if st := request.args.get("state"):
        q = q.join(State, Region.state_id == State.id).filter(State.slug == st)
    if rg := request.args.get("region"):
        q = q.filter(Region.slug == rg)
    if kind := request.args.get("kind"):
        q = q.filter(DistrictProduct.kind == kind)
    if term := request.args.get("q", "").strip():
        q = q.filter(or_(DistrictProduct.name.ilike(f"%{term}%"), Region.name.ilike(f"%{term}%")))
    if not rg:
        q = q.filter(DistrictProduct.basis == "direct")
    if request.args.get("per_state") == "1":   # one product per state — for "tour the country" rails
        seen, items = set(), []
        for p in q.order_by(Region.state, DistrictProduct.id):
            if p.region.state not in seen:
                seen.add(p.region.state); items.append(product_out(p, True))
        return {"items": items, "total": len(items), "page": 1, "size": len(items)}
    return _paginate(q.order_by(Region.state, Region.name, DistrictProduct.id), lambda p: product_out(p, True))


@bp.get("/categories")
def categories():
    return {"items": [c.to_dict() for c in SkillCategory.query.order_by(SkillCategory.name)]}


# ----------------------------------------------------------------- skills --
@bp.get("/skills")
def skills():
    q = _region_filter(_live(TraditionalSkill, SKILL_PUBLIC_STATUSES), TraditionalSkill)
    if cat := request.args.get("category"):
        q = q.join(SkillCategory).filter(SkillCategory.slug == cat)
    if status := request.args.get("status"):
        q = q.filter(TraditionalSkill.verification_status == status)
    if term := request.args.get("q", "").strip():
        like = f"%{term}%"
        q = q.filter(or_(TraditionalSkill.name.ilike(like), TraditionalSkill.summary.ilike(like),
                         TraditionalSkill.description.ilike(like)))
    return _paginate(q.order_by(TraditionalSkill.verification_status.desc(), TraditionalSkill.name), skill_out)


@bp.get("/skills/<slug>")
def skill_detail(slug):
    s = _get_or_404(_live(TraditionalSkill, SKILL_PUBLIC_STATUSES).filter_by(slug=slug), "Skill not found")
    return {
        "skill": skill_out(s, full=True),
        "trainings": [training_out(t) for t in _live(TrainingProgram).filter_by(skill_id=s.id)],
        "apprenticeships": [apprenticeship_out(a) for a in _live(Apprenticeship).filter_by(skill_id=s.id)],
        "jobs": [job_out(j) for j in _live(JobListing).filter_by(skill_id=s.id)],
        "destinations": [destination_out(d) for d in _live(TourismDestination)
                         .filter(TourismDestination.related_skills.any(id=s.id))],
    }



# ----------------------------------------------------------- opportunities --
def _opportunity_list(model, mapper, title_col):
    q = _region_filter(_live(model), model)
    if skill := request.args.get("skill"):
        q = q.join(TraditionalSkill, model.skill_id == TraditionalSkill.id).filter(TraditionalSkill.slug == skill)
    if term := request.args.get("q", "").strip():
        q = q.filter(or_(title_col.ilike(f"%{term}%"), model.description.ilike(f"%{term}%")))
    if request.args.get("open") == "1":
        q = q.filter(or_(model.deadline.is_(None), model.deadline >= date.today()))
    return q


@bp.get("/trainings")
def trainings():
    q = _opportunity_list(TrainingProgram, training_out, TrainingProgram.title)
    if mode := request.args.get("mode"):
        q = q.filter(TrainingProgram.mode == mode)
    return _paginate(q.order_by(TrainingProgram.deadline.is_(None), TrainingProgram.deadline), training_out)


@bp.get("/trainings/<int:tid>")
def training_detail(tid):
    t = _get_or_404(_live(TrainingProgram).filter_by(id=tid), "Training programme not found")
    return {"training": training_out(t, full=True)}


@bp.get("/apprenticeships")
def apprenticeships():
    q = _opportunity_list(Apprenticeship, apprenticeship_out, Apprenticeship.title)
    return _paginate(q.order_by(Apprenticeship.deadline.is_(None), Apprenticeship.deadline), apprenticeship_out)


@bp.get("/apprenticeships/<int:aid>")
def apprenticeship_detail(aid):
    a = _get_or_404(_live(Apprenticeship).filter_by(id=aid), "Apprenticeship not found")
    return {"apprenticeship": apprenticeship_out(a, full=True)}


@bp.get("/jobs")
def jobs():
    q = _opportunity_list(JobListing, job_out, JobListing.title)
    if cat := request.args.get("category"):
        q = q.filter(JobListing.category == cat)
    return _paginate(q.order_by(JobListing.created_at.desc()), job_out)


@bp.get("/jobs/<int:jid>")
def job_detail(jid):
    j = _get_or_404(_live(JobListing).filter_by(id=jid), "Job listing not found")
    return {"job": job_out(j, full=True)}


# ---------------------------------------------------------------- tourism --
@bp.get("/destinations")
def destinations():
    q = _region_filter(_live(TourismDestination), TourismDestination)
    if term := request.args.get("q", "").strip():
        q = q.filter(or_(TourismDestination.name.ilike(f"%{term}%"), TourismDestination.summary.ilike(f"%{term}%")))
    return _paginate(q.order_by(TourismDestination.region_id, TourismDestination.name), destination_out)


@bp.get("/destinations/<slug>")
def destination_detail(slug):
    d = _get_or_404(_live(TourismDestination).filter_by(slug=slug), "Destination not found")
    return {"destination": destination_out(d, full=True),
            "jobs": [job_out(j) for j in _live(JobListing).filter_by(region_id=d.region_id)
                     .filter(JobListing.category.in_(("tourism", "hospitality"))).limit(4)]}


# ----------------------------------------------------------------- search --
@bp.get("/search")
def search():
    term = request.args.get("q", "").strip()
    if len(term) < 2:
        return {"query": term, "states": [], "districts": [], "products": [], "skills": [], "destinations": [],
                "trainings": [], "jobs": []}
    like = f"%{term}%"
    return {
        "query": term,
        "states": [state_brief(s) for s in State.query.filter(State.name.ilike(like) | State.capital.ilike(like)).limit(5)],
        "districts": [region_brief(r) for r in Region.query.filter(Region.name.ilike(like))
                      .order_by(Region.featured.desc(), Region.is_capital.desc(), Region.name).limit(8)],
        "products": [product_out(p, True) for p in DistrictProduct.query.filter(DistrictProduct.name.ilike(like),
                     DistrictProduct.basis == "direct").limit(8)],
        "skills": [skill_out(s) for s in _live(TraditionalSkill, SKILL_PUBLIC_STATUSES)
                   .filter(or_(TraditionalSkill.name.ilike(like), TraditionalSkill.summary.ilike(like))).limit(6)],
        "destinations": [destination_out(d) for d in _live(TourismDestination)
                         .filter(or_(TourismDestination.name.ilike(like), TourismDestination.summary.ilike(like))).limit(6)],
        "trainings": [training_out(t) for t in _live(TrainingProgram).filter(TrainingProgram.title.ilike(like)).limit(6)],
        "jobs": [job_out(j) for j in _live(JobListing).filter(JobListing.title.ilike(like)).limit(6)],
    }


@bp.get("/stats/public")
def public_stats():
    return {
        "states": State.query.filter_by(kind="state").count(),
        "uts": State.query.filter_by(kind="ut").count(),
        "districts": Region.query.count(),
        "capitals": Region.query.filter_by(is_capital=True).count(),
        "products": DistrictProduct.query.filter_by(basis="direct").count(),
        "craft_products": DistrictProduct.query.filter_by(basis="direct", kind="craft").count(),
        "districts_covered": db.session.query(func.count(func.distinct(DistrictProduct.region_id))).scalar(),
        "regions": Region.query.count(),
        "skills": _live(TraditionalSkill, SKILL_PUBLIC_STATUSES).count(),
        "verified_skills": _live(TraditionalSkill, ("verified",)).count(),
        "destinations": _live(TourismDestination).count(),
        "opportunities": _live(TrainingProgram).count() + _live(Apprenticeship).count() + _live(JobListing).count(),
        "members": User.query.filter(User.deleted_at.is_(None)).count(),
    }


# ---------------------------------------------------------------- reports ---


REPORTABLE = {"skill": TraditionalSkill, "training": TrainingProgram,
              "apprenticeship": Apprenticeship, "job": JobListing, "destination": TourismDestination}


@bp.post("/reports")
@login_required()
def report():
    rate_limit(f"report:{g.user.id}", 10, 3600)
    d = body()
    require(d, "entity_type", "entity_id", "reason")
    model = REPORTABLE.get(d["entity_type"])
    if not model or not db.session.get(model, int(d["entity_id"])):
        abort(400, "Unknown item.")
    r = Report(reporter_id=g.user.id, entity_type=d["entity_type"], entity_id=int(d["entity_id"]),
               reason=clean(d["reason"], 500))
    db.session.add(r)
    for admin in User.query.filter_by(role="admin", is_active=True):
        notify(admin.id, "New content report", f"{d['entity_type']} #{d['entity_id']}: {r.reason[:100]}", "/admin")
    db.session.commit()
    return {"ok": True, "message": "Thanks — an administrator will review this report."}, 201
