"""Optional AI assistant using a small Retrieval-Augmented Generation pipeline.

question → permission check → retrieve public DB records → grounded context
        → LLM (Gemini, if GEMINI_API_KEY is set) → validate → answer + links

If no key is configured or the API fails, a deterministic answer built purely
from the retrieved records is returned, so the site always keeps working.
"""
import re

import requests
from flask import Blueprint, current_app, request, abort

from ..models import TraditionalSkill, TourismDestination, TrainingProgram, JobListing, Apprenticeship
from ..security import body, rate_limit, optional_user
from ..serializers import PUBLIC_STATUSES, SKILL_PUBLIC_STATUSES

bp = Blueprint("assistant", __name__)

STOP = set("a an the is are was what which who how where can i me my to of in on for and or with about do does "
           "find show tell any some there near learn want please give list".split())
STATUS_TEXT = {"verified": "VERIFIED", "pending": "PENDING VERIFICATION", "demo": "SAMPLE/DEMO DATA"}

HOW_TO = {
    "apply": "To apply: log in as a learner, open a training, apprenticeship or job listing and press “Apply”. "
             "Track progress under My Applications (Submitted → Under Review → Accepted/Rejected → Completed).",
    "register": "Use Register in the top bar and pick Learner, Artisan/Trainer or Employer. Artisan and employer "
                "profiles become public after administrator verification.",
}


def _terms(q):
    return [w for w in re.findall(r"[a-z]{3,}", q.lower()) if w not in STOP][:8]


def _match(model, cols, terms, statuses, limit=4):
    q = model.query.filter(model.verification_status.in_(statuses))
    if hasattr(model, "deleted_at"):
        q = q.filter(model.deleted_at.is_(None))
    rows = q.all()
    scored = []
    for r in rows:
        text = " ".join(str(getattr(r, c) or "") for c in cols).lower()
        if r.region:
            text += " " + r.region.name.lower()
        s = sum(text.count(t) for t in terms)
        if s:
            scored.append((s, r))
    scored.sort(key=lambda x: -x[0])
    return [r for _, r in scored[:limit]]


def retrieve(question):
    terms = _terms(question)
    if not terms:
        return []
    recs = []
    for s in _match(TraditionalSkill, ("name", "summary", "description", "tools_materials"), terms, SKILL_PUBLIC_STATUSES):
        recs.append({"type": "Skill", "title": s.name, "link": f"/skills/{s.slug}", "status": s.verification_status,
                     "text": f"{s.summary or ''} Region: {s.region.name}. Category: {s.category.name}. "
                             f"Source: {s.source_name or 'not yet recorded'}."})
    for d in _match(TourismDestination, ("name", "summary", "description", "kind"), terms, PUBLIC_STATUSES):
        recs.append({"type": "Destination", "title": d.name, "link": f"/tourism/{d.slug}", "status": d.verification_status,
                     "text": f"{d.summary or ''} Region: {d.region.name}."})
    for t in _match(TrainingProgram, ("title", "description", "location"), terms, PUBLIC_STATUSES, 3):
        fee = f"₹{float(t.fee):,.0f}" if t.fee is not None else "not provided"
        recs.append({"type": "Training", "title": t.title, "link": f"/training/{t.id}", "status": t.verification_status,
                     "text": f"Skill: {t.skill.name}. Duration: {t.duration or 'not provided'}. Fee: {fee}. "
                             f"Region: {t.region.name}."})
    for a in _match(Apprenticeship, ("title", "description", "location"), terms, PUBLIC_STATUSES, 2):
        recs.append({"type": "Apprenticeship", "title": a.title, "link": f"/apprenticeships/{a.id}",
                     "status": a.verification_status, "text": f"Skill: {a.skill.name}. Region: {a.region.name}."})
    for j in _match(JobListing, ("title", "description", "required_skills", "category"), terms, PUBLIC_STATUSES, 3):
        recs.append({"type": "Job", "title": j.title, "link": f"/jobs/{j.id}", "status": j.verification_status,
                     "text": f"Employer: {j.employer.org_name}. Region: {j.region.name}. Category: {j.category}."})
    return recs[:12]


def _fallback(question, recs):
    q = question.lower()
    tips = [v for k, v in HOW_TO.items() if k in q]
    if not recs and not tips:
        return ("I couldn't find matching records in the portal yet. Information is being collected and will be "
                "updated after local verification. Try searching for a craft (e.g. “silk”, “wood carving”) "
                "or a region (Mysuru, Salem, Dhanbad).")
    lines = tips[:]
    if recs:
        lines.append("Here is what the portal currently holds:")
        for r in recs:
            lines.append(f"• {r['type']}: {r['title']} [{STATUS_TEXT[r['status']]}] — {r['text']}")
    if any(r["status"] == "demo" for r in recs):
        lines.append("Note: items marked SAMPLE/DEMO DATA are demonstration records, not real listings.")
    return "\n".join(lines)


def _gemini(question, recs):
    key = current_app.config["GEMINI_API_KEY"]
    context = "\n".join(f"[{i + 1}] {r['type']} | {r['title']} | status={STATUS_TEXT[r['status']]} | {r['text']}"
                        for i, r in enumerate(recs)) or "(no matching records)"
    system = ("You are the help assistant of the Local Traditional Skill Development, Tourism & Employment portal "
              "covering Mysuru, Salem and Dhanbad. Answer ONLY from the CONTEXT records. Never invent artisan names, "
              "phone numbers, fees, seats, jobs, training programmes, statistics or schemes. Always say whether an "
              "item is verified, pending verification or sample/demo data. If the context does not contain the "
              "answer, say the information is not available yet. Do not make decisions for the user. "
              "Keep answers under 150 words and cite records like [1].")
    url = (f"https://generativelanguage.googleapis.com/v1beta/models/"
           f"{current_app.config['GEMINI_MODEL']}:generateContent")
    payload = {"systemInstruction": {"parts": [{"text": system}]},
               "contents": [{"role": "user", "parts": [{"text": f"CONTEXT:\n{context}\n\nQUESTION: {question}"}]}],
               "generationConfig": {"temperature": 0.2, "maxOutputTokens": 400}}
    resp = requests.post(url, json=payload, headers={"x-goog-api-key": key}, timeout=15)
    resp.raise_for_status()
    text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
    # validation: strip anything that looks like a phone number — none are ever in the context
    return re.sub(r"(\+?\d[\d\s-]{8,}\d)", "[contact via portal]", text).strip()


@bp.post("/assistant/chat")
def chat():
    optional_user()
    rate_limit(f"ai:{request.remote_addr}", 20, 60)
    question = (body().get("message") or "").strip()[:500]
    if not question:
        abort(400, "Please type a question.")
    recs = retrieve(question)
    mode = "fallback"
    answer = None
    if current_app.config["GEMINI_API_KEY"]:
        try:
            answer, mode = _gemini(question, recs), "ai"
        except Exception as exc:  # network / quota / parsing — degrade gracefully
            current_app.logger.warning("Gemini failed: %s", exc)
    if not answer:
        answer = _fallback(question, recs)
    return {"answer": answer, "mode": mode,
            "sources": [{"title": r["title"], "type": r["type"], "link": r["link"], "status": r["status"]}
                        for r in recs]}
