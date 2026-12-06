"""SQLAlchemy models — mirrors database/schema.sql (MySQL).

Verification statuses used everywhere:
    verified  – confirmed against a reliable source / admin check
    pending   – submitted or researched, awaiting verification
    demo      – demonstration (sample) data, always labelled in the UI
    inactive  – rejected / deactivated / soft-hidden
"""
from datetime import datetime, date
from decimal import Decimal

from sqlalchemy import UniqueConstraint, Index
from .extensions import db

VERIFICATION = ("verified", "pending", "demo", "inactive")
ROLES = ("learner", "artisan", "employer", "admin")
APP_STATUSES = ("submitted", "under_review", "accepted", "rejected", "completed", "withdrawn")


def _ser(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    return value


class Base(db.Model):
    __abstract__ = True
    id = db.Column(db.Integer, primary_key=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    _hidden = ()

    def to_dict(self, **extra):
        d = {c.name: _ser(getattr(self, c.name)) for c in self.__table__.columns if c.name not in self._hidden}
        d.update(extra)
        return d


class SoftDelete:
    deleted_at = db.Column(db.DateTime, nullable=True)


class Verifiable:
    verification_status = db.Column(db.Enum(*VERIFICATION, name="verification_status"),
                                    default="pending", nullable=False, index=True)
    source_name = db.Column(db.String(255))
    source_url = db.Column(db.String(500))
    last_verified = db.Column(db.Date)


# ---------------------------------------------------------------- users ----
class User(Base, SoftDelete):
    __tablename__ = "users"
    _hidden = ("password_hash",)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(190), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum(*ROLES, name="user_role"), nullable=False, index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"))
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    last_login = db.Column(db.DateTime)

    region = db.relationship("Region")
    learner_profile = db.relationship("LearnerProfile", uselist=False, back_populates="user")
    artisan_profile = db.relationship("ArtisanProfile", uselist=False, back_populates="user")
    employer_profile = db.relationship("EmployerProfile", uselist=False, back_populates="user")


class LearnerProfile(Base):
    __tablename__ = "learner_profiles"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    phone = db.Column(db.String(20))
    bio = db.Column(db.Text)
    experience_level = db.Column(db.Enum("beginner", "intermediate", "advanced", name="exp_level"), default="beginner")
    preferred_location = db.Column(db.String(120))
    interests = db.Column(db.String(500))          # comma-separated skill slugs
    portfolio = db.Column(db.Text)                 # JSON list of {title, description, image_url}
    user = db.relationship("User", back_populates="learner_profile")


class ArtisanProfile(Base, Verifiable):
    __tablename__ = "artisan_profiles"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    display_name = db.Column(db.String(150), nullable=False, index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    locality = db.Column(db.String(150))
    experience_years = db.Column(db.Integer, default=0)
    biography = db.Column(db.Text)
    languages = db.Column(db.String(200))
    photo_url = db.Column(db.String(500))
    contact_phone = db.Column(db.String(20))
    contact_email = db.Column(db.String(190))
    show_contact = db.Column(db.Boolean, default=False, nullable=False)
    available_for_training = db.Column(db.Boolean, default=True, nullable=False)
    availability_note = db.Column(db.String(255))

    user = db.relationship("User", back_populates="artisan_profile")
    region = db.relationship("Region")
    skills = db.relationship("TraditionalSkill", secondary="artisan_skills", backref="artisans")
    portfolio = db.relationship("ArtisanPortfolio", cascade="all, delete-orphan", backref="artisan")


class EmployerProfile(Base, Verifiable):
    __tablename__ = "employer_profiles"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    org_name = db.Column(db.String(200), nullable=False)
    org_type = db.Column(db.Enum("craft", "tourism", "training", "other", name="org_type"), default="craft")
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"))
    description = db.Column(db.Text)
    website = db.Column(db.String(300))
    user = db.relationship("User", back_populates="employer_profile")
    region = db.relationship("Region")


# -------------------------------------------------------------- catalogue --
class State(Base):
    """A state or union territory. Districts (regions) belong to it."""
    __tablename__ = "states"
    slug = db.Column(db.String(80), unique=True, nullable=False)
    name = db.Column(db.String(100), unique=True, nullable=False)
    kind = db.Column(db.Enum("state", "ut", name="state_kind"), nullable=False, default="state")
    capital = db.Column(db.String(100))
    capital_note = db.Column(db.String(255))
    capital_region_id = db.Column(db.Integer, db.ForeignKey("regions.id", use_alter=True, name="fk_state_capital"))
    accent = db.Column(db.String(20))
    language = db.Column(db.String(120))            # main language(s) shown with the quote
    quote = db.Column(db.String(400))               # in the original script
    quote_en = db.Column(db.String(400))            # English meaning
    quote_by = db.Column(db.String(200))            # author / source
    heritage_image_url = db.Column(db.String(500))  # optional real archival photo (public domain / licensed)
    heritage_image_credit = db.Column(db.String(300))
    capital_region = db.relationship("Region", foreign_keys=[capital_region_id], post_update=True)


class Region(Base, Verifiable):
    """A district. Mysuru, Salem and Dhanbad carry the richest content; every other
    district is listed from the official directory and filled in over time."""
    __tablename__ = "regions"
    slug = db.Column(db.String(120), unique=True, nullable=False)
    state_id = db.Column(db.Integer, db.ForeignKey("states.id"), index=True)
    is_capital = db.Column(db.Boolean, default=False, nullable=False, index=True)
    featured = db.Column(db.Boolean, default=False, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    district = db.Column(db.String(100), nullable=False)
    state = db.Column(db.String(100), nullable=False)
    tagline = db.Column(db.String(255))
    description = db.Column(db.Text)
    accent = db.Column(db.String(20))   # UI accent colour
    state_ref = db.relationship("State", foreign_keys=[state_id])


class DistrictProduct(Base, Verifiable):
    """Official 'One District One Product' (ODOP) entry for a district — the government-identified product
    that drives local livelihoods (crafts, handloom, agri-food, marine, industry, tourism).
    basis: direct = listed for this district; parent = district carved recently, product listed for the
    parent district; state = no district-level listing yet, state-level products shown."""
    __tablename__ = "district_products"
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False, index=True)
    category = db.Column(db.String(60), nullable=False)          # as in the ODOP list
    kind = db.Column(db.String(20), nullable=False, index=True)   # craft/textile/agrifood/marine/industry/tourism
    basis = db.Column(db.String(10), default="direct", nullable=False)
    basis_note = db.Column(db.String(200))
    region = db.relationship("Region", backref=db.backref("products", lazy="dynamic"))


class SkillCategory(Base):
    __tablename__ = "skill_categories"
    name = db.Column(db.String(100), unique=True, nullable=False)
    slug = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.String(300))


class TraditionalSkill(Base, Verifiable, SoftDelete):
    __tablename__ = "traditional_skills"
    name = db.Column(db.String(150), nullable=False, index=True)
    slug = db.Column(db.String(150), unique=True, nullable=False)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("skill_categories.id"), nullable=False, index=True)
    summary = db.Column(db.String(300))
    description = db.Column(db.Text)
    history = db.Column(db.Text)
    tools_materials = db.Column(db.Text)
    techniques = db.Column(db.Text)
    image_url = db.Column(db.String(500))
    motif = db.Column(db.String(30))           # which vector illustration to render
    gi_status = db.Column(db.String(200))       # e.g. "GI registered (No. 24)"
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"))

    region = db.relationship("Region")
    category = db.relationship("SkillCategory")


class ArtisanSkill(db.Model):
    __tablename__ = "artisan_skills"
    artisan_id = db.Column(db.Integer, db.ForeignKey("artisan_profiles.id", ondelete="CASCADE"), primary_key=True)
    skill_id = db.Column(db.Integer, db.ForeignKey("traditional_skills.id", ondelete="CASCADE"), primary_key=True)
    proficiency = db.Column(db.String(40), default="expert")


class ArtisanPortfolio(Base):
    __tablename__ = "artisan_portfolios"
    artisan_id = db.Column(db.Integer, db.ForeignKey("artisan_profiles.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.String(500))
    image_url = db.Column(db.String(500))


# ------------------------------------------------------ training / jobs ----
class TrainingProgram(Base, Verifiable, SoftDelete):
    __tablename__ = "training_programs"
    artisan_id = db.Column(db.Integer, db.ForeignKey("artisan_profiles.id"), index=True)
    skill_id = db.Column(db.Integer, db.ForeignKey("traditional_skills.id"), nullable=False, index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    duration = db.Column(db.String(80))
    fee = db.Column(db.Numeric(10, 2))         # NULL = not provided
    location = db.Column(db.String(200))
    seats = db.Column(db.Integer)
    eligibility = db.Column(db.String(300))
    deadline = db.Column(db.Date)
    mode = db.Column(db.Enum("in_person", "online", "hybrid", name="training_mode"), default="in_person")
    artisan = db.relationship("ArtisanProfile")
    skill = db.relationship("TraditionalSkill")
    region = db.relationship("Region")


class Apprenticeship(Base, Verifiable, SoftDelete):
    __tablename__ = "apprenticeships"
    artisan_id = db.Column(db.Integer, db.ForeignKey("artisan_profiles.id"))
    employer_id = db.Column(db.Integer, db.ForeignKey("employer_profiles.id"))
    skill_id = db.Column(db.Integer, db.ForeignKey("traditional_skills.id"), nullable=False, index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    duration = db.Column(db.String(80))
    stipend = db.Column(db.String(120))
    location = db.Column(db.String(200))
    seats = db.Column(db.Integer)
    eligibility = db.Column(db.String(300))
    deadline = db.Column(db.Date)
    artisan = db.relationship("ArtisanProfile")
    employer = db.relationship("EmployerProfile")
    skill = db.relationship("TraditionalSkill")
    region = db.relationship("Region")


class JobListing(Base, Verifiable, SoftDelete):
    __tablename__ = "job_listings"
    employer_id = db.Column(db.Integer, db.ForeignKey("employer_profiles.id"), nullable=False, index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    skill_id = db.Column(db.Integer, db.ForeignKey("traditional_skills.id"))
    category = db.Column(db.Enum("craft", "artisan_assistant", "workshop", "handloom", "tourism", "hospitality",
                                 name="job_category"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False, index=True)
    description = db.Column(db.Text)
    required_skills = db.Column(db.String(400))
    experience_required = db.Column(db.String(120))
    compensation = db.Column(db.String(120))
    location = db.Column(db.String(200))
    deadline = db.Column(db.Date)
    application_method = db.Column(db.String(300), default="Apply through the portal")
    employer = db.relationship("EmployerProfile")
    region = db.relationship("Region")
    skill = db.relationship("TraditionalSkill")


class _ApplicationMixin:
    message = db.Column(db.Text)
    status = db.Column(db.Enum(*APP_STATUSES, name="application_status"), default="submitted", nullable=False, index=True)
    reviewer_note = db.Column(db.String(500))


class TrainingApplication(Base, _ApplicationMixin):
    __tablename__ = "training_applications"
    __table_args__ = (UniqueConstraint("program_id", "learner_id", name="uq_training_app"),)
    program_id = db.Column(db.Integer, db.ForeignKey("training_programs.id", ondelete="CASCADE"), nullable=False)
    learner_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    program = db.relationship("TrainingProgram")
    learner = db.relationship("User")


class ApprenticeshipApplication(Base, _ApplicationMixin):
    __tablename__ = "apprenticeship_applications"
    __table_args__ = (UniqueConstraint("apprenticeship_id", "learner_id", name="uq_appr_app"),)
    apprenticeship_id = db.Column(db.Integer, db.ForeignKey("apprenticeships.id", ondelete="CASCADE"), nullable=False)
    learner_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    apprenticeship = db.relationship("Apprenticeship")
    learner = db.relationship("User")


class JobApplication(Base, _ApplicationMixin):
    __tablename__ = "job_applications"
    __table_args__ = (UniqueConstraint("job_id", "learner_id", name="uq_job_app"),)
    job_id = db.Column(db.Integer, db.ForeignKey("job_listings.id", ondelete="CASCADE"), nullable=False)
    learner_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job = db.relationship("JobListing")
    learner = db.relationship("User")


# ---------------------------------------------------------------- tourism --
class TourismDestination(Base, Verifiable, SoftDelete):
    __tablename__ = "tourism_destinations"
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False, index=True)
    name = db.Column(db.String(150), nullable=False, index=True)
    slug = db.Column(db.String(150), unique=True, nullable=False)
    kind = db.Column(db.String(60))              # palace, hill, dam, lake, fort, temple ...
    location = db.Column(db.String(200))
    summary = db.Column(db.String(300))
    description = db.Column(db.Text)
    significance = db.Column(db.Text)
    visitor_info = db.Column(db.Text)            # only verified info; else NULL
    image_url = db.Column(db.String(500))
    motif = db.Column(db.String(30))
    region = db.relationship("Region")
    related_skills = db.relationship("TraditionalSkill", secondary="destination_skills")


class DestinationSkill(db.Model):
    __tablename__ = "destination_skills"
    destination_id = db.Column(db.Integer, db.ForeignKey("tourism_destinations.id", ondelete="CASCADE"), primary_key=True)
    skill_id = db.Column(db.Integer, db.ForeignKey("traditional_skills.id", ondelete="CASCADE"), primary_key=True)


class TourismService(Base, Verifiable, SoftDelete):
    __tablename__ = "tourism_services"
    destination_id = db.Column(db.Integer, db.ForeignKey("tourism_destinations.id"), index=True)
    region_id = db.Column(db.Integer, db.ForeignKey("regions.id"), nullable=False)
    employer_id = db.Column(db.Integer, db.ForeignKey("employer_profiles.id"))
    name = db.Column(db.String(200), nullable=False)
    service_type = db.Column(db.Enum("guide", "homestay", "food", "transport", "craft_experience", "retail", "other",
                                     name="service_type"), nullable=False)
    description = db.Column(db.Text)
    destination = db.relationship("TourismDestination", backref="services")
    region = db.relationship("Region")


# ------------------------------------------------------------- engagement --
class SavedListing(Base):
    __tablename__ = "saved_listings"
    __table_args__ = (UniqueConstraint("user_id", "listing_type", "listing_id", name="uq_saved"),)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_type = db.Column(db.Enum("skill", "artisan", "training", "apprenticeship", "job", "destination",
                                     name="listing_type"), nullable=False)
    listing_id = db.Column(db.Integer, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    body = db.Column(db.String(500))
    link = db.Column(db.String(300))
    is_read = db.Column(db.Boolean, default=False, nullable=False)


class Review(Base):
    __tablename__ = "reviews"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_type = db.Column(db.String(30), nullable=False)
    target_id = db.Column(db.Integer, nullable=False)
    rating = db.Column(db.SmallInteger)
    comment = db.Column(db.Text)
    status = db.Column(db.Enum("visible", "hidden", name="review_status"), default="visible")
    __table_args__ = (Index("ix_review_target", "target_type", "target_id"),)


class AdminVerification(Base):
    __tablename__ = "admin_verifications"
    admin_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    entity_type = db.Column(db.String(40), nullable=False)
    entity_id = db.Column(db.Integer, nullable=False)
    action = db.Column(db.Enum("verified", "rejected", "deactivated", "restored", "marked_demo", name="verif_action"),
                       nullable=False)
    notes = db.Column(db.String(500))
    admin = db.relationship("User")


class Report(Base):
    __tablename__ = "reports"
    reporter_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    entity_type = db.Column(db.String(40), nullable=False)
    entity_id = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.String(500), nullable=False)
    status = db.Column(db.Enum("open", "resolved", "dismissed", name="report_status"), default="open", index=True)
    resolved_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    reporter = db.relationship("User", foreign_keys=[reporter_id])


class AuditLog(db.Model):
    __tablename__ = "audit_logs"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    action = db.Column(db.String(80), nullable=False)
    entity_type = db.Column(db.String(40))
    entity_id = db.Column(db.Integer)
    details = db.Column(db.String(500))
    ip_address = db.Column(db.String(45))
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)

    def to_dict(self):
        return {c.name: _ser(getattr(self, c.name)) for c in self.__table__.columns}



