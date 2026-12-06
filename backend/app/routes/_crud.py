"""Field specs + helpers for listings that artisans / employers create.

Every create or material edit puts the listing back into 'pending' so that an
administrator must approve it before it becomes public.
"""
from datetime import datetime
from decimal import Decimal, InvalidOperation

from flask import abort

from ..extensions import db
from ..models import TraditionalSkill, Region
from ..security import clean, parse_date, parse_int

TEXT = "text"; INT = "int"; DATE = "date"; MONEY = "money"

TRAINING_FIELDS = {"title": (TEXT, 200), "description": (TEXT, 5000), "duration": (TEXT, 80), "fee": (MONEY, None),
                   "location": (TEXT, 200), "seats": (INT, None), "eligibility": (TEXT, 300),
                   "deadline": (DATE, None), "mode": (TEXT, 20)}
APPRENTICESHIP_FIELDS = {"title": (TEXT, 200), "description": (TEXT, 5000), "duration": (TEXT, 80),
                         "stipend": (TEXT, 120), "location": (TEXT, 200), "seats": (INT, None),
                         "eligibility": (TEXT, 300), "deadline": (DATE, None)}
JOB_FIELDS = {"title": (TEXT, 200), "description": (TEXT, 5000), "required_skills": (TEXT, 400),
              "experience_required": (TEXT, 120), "compensation": (TEXT, 120), "location": (TEXT, 200),
              "deadline": (DATE, None), "application_method": (TEXT, 300), "category": (TEXT, 30)}
SERVICE_FIELDS = {"name": (TEXT, 200), "description": (TEXT, 3000), "service_type": (TEXT, 30)}

ENUMS = {"mode": ("in_person", "online", "hybrid"),
         "category": ("craft", "artisan_assistant", "workshop", "handloom", "tourism", "hospitality"),
         "service_type": ("guide", "homestay", "food", "transport", "craft_experience", "retail", "other")}


def apply_fields(obj, data, spec):
    for name, (kind, n) in spec.items():
        if name not in data:
            continue
        v = data[name]
        if kind == TEXT:
            v = clean(v, n)
            if name in ENUMS and v not in ENUMS[name]:
                abort(400, f"Invalid value for {name}.")
        elif kind == INT:
            v = parse_int(v, None, 0, 100000)
        elif kind == DATE:
            v = parse_date(v)
        elif kind == MONEY:
            if v in (None, ""):
                v = None
            else:
                try:
                    v = Decimal(str(v))
                except InvalidOperation:
                    abort(400, "Fee must be a number.")
                if v < 0:
                    abort(400, "Fee cannot be negative.")
        setattr(obj, name, v)
    if "skill_id" in data:
        skill = db.session.get(TraditionalSkill, parse_int(data["skill_id"]))
        if not skill:
            abort(400, "Choose a valid traditional skill.")
        obj.skill_id = skill.id
    if "region_id" in data and data["region_id"]:
        if not db.session.get(Region, parse_int(data["region_id"])):
            abort(400, "Choose a valid region.")
        obj.region_id = parse_int(data["region_id"])
    obj.verification_status = "pending"


def soft_delete(obj):
    obj.deleted_at = datetime.utcnow()
    obj.verification_status = "inactive"
