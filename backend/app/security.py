"""Authentication, role-based access control and small request helpers."""
import re
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from functools import wraps

import jwt
from flask import current_app, request, g, abort
from werkzeug.security import generate_password_hash, check_password_hash

from .extensions import db
from .models import User, AuditLog, Notification

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(pw: str) -> str:
    return generate_password_hash(pw, method="scrypt")


def verify_password(pw_hash: str, pw: str) -> bool:
    return check_password_hash(pw_hash, pw)


def password_problem(pw: str):
    if len(pw or "") < 8:
        return "Password must be at least 8 characters."
    if not re.search(r"[A-Za-z]", pw) or not re.search(r"\d", pw):
        return "Password must contain letters and numbers."
    return None


def issue_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user.id), "role": user.role, "iat": now,
               "exp": now + current_app.config["JWT_EXPIRES"]}
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def _user_from_request():
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    try:
        data = jwt.decode(header[7:], current_app.config["SECRET_KEY"], algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    user = db.session.get(User, int(data["sub"]))
    if not user or not user.is_active or user.deleted_at:
        return None
    return user


def optional_user():
    g.user = _user_from_request()
    return g.user


def login_required(*roles):
    """@login_required() for any signed-in user, @login_required('admin') for a role."""
    def deco(fn):
        @wraps(fn)
        def wrapper(*a, **kw):
            user = _user_from_request()
            if not user:
                abort(401, "Please log in to continue.")
            if roles and user.role not in roles:
                abort(403, "You do not have permission for this action.")
            g.user = user
            return fn(*a, **kw)
        return wrapper
    return deco


# --------------------------------------------------- naive rate limiting ----
_hits = defaultdict(deque)


def rate_limit(key: str, limit: int, window: int):
    now = time.time()
    q = _hits[key]
    while q and q[0] < now - window:
        q.popleft()
    if len(q) >= limit:
        abort(429, "Too many attempts. Please wait a minute and try again.")
    q.append(now)


# ---------------------------------------------------------- side effects ----
def audit(action, entity_type=None, entity_id=None, details=None, user_id=None):
    uid = user_id if user_id is not None else getattr(getattr(g, "user", None), "id", None)
    db.session.add(AuditLog(user_id=uid, action=action, entity_type=entity_type, entity_id=entity_id,
                            details=(details or "")[:500], ip_address=request.remote_addr))


def notify(user_id, title, body="", link=None):
    if user_id:
        db.session.add(Notification(user_id=user_id, title=title, body=body[:500], link=link))


# ------------------------------------------------------- input helpers -----
def body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400, "Request body must be JSON.")
    return data


def clean(value, max_len=None):
    if value is None:
        return None
    value = str(value).strip()
    value = re.sub(r"<[^>]*>", "", value)  # strip any HTML tags
    if max_len:
        value = value[:max_len]
    return value or None


def require(data, *fields):
    missing = [f for f in fields if not str(data.get(f) or "").strip()]
    if missing:
        abort(400, f"Missing required field(s): {', '.join(missing)}")


def parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
    except ValueError:
        abort(400, "Dates must be in YYYY-MM-DD format.")


def parse_int(value, default=None, lo=None, hi=None):
    if value in (None, ""):
        return default
    try:
        v = int(value)
    except (TypeError, ValueError):
        abort(400, "Expected a whole number.")
    if lo is not None and v < lo or hi is not None and v > hi:
        abort(400, "Number out of allowed range.")
    return v
