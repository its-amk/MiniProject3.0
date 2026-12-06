import os
from flask import abort, Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from .config import Config
from .extensions import db


def create_app(config_object=Config):
    app = Flask(__name__)
    app.config.from_object(config_object)
    os.makedirs(app.config["UPLOAD_DIR"], exist_ok=True)

    db.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    from .routes.auth import bp as auth_bp
    from .routes.public import bp as public_bp
    from .routes.learner import bp as learner_bp
    from .routes.artisan import bp as artisan_bp
    from .routes.employer import bp as employer_bp
    from .routes.admin import bp as admin_bp
    from .routes.assistant import bp as assistant_bp
    for bp in (auth_bp, public_bp, learner_bp, artisan_bp, employer_bp, admin_bp, assistant_bp):
        app.register_blueprint(bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        return {"status": "ok", "ai_enabled": bool(app.config["GEMINI_API_KEY"])}

    @app.get("/uploads/<path:name>")
    def uploads(name):
        return send_from_directory(app.config["UPLOAD_DIR"], name)

    @app.errorhandler(HTTPException)
    def http_error(e):
        return jsonify(error=e.description or e.name), e.code

    @app.errorhandler(Exception)
    def server_error(e):  # pragma: no cover
        app.logger.exception(e)
        return jsonify(error="Something went wrong on the server."), 500

    # Serve the built React app (frontend/dist) when present, for single-server deploys.
    dist = os.path.abspath(os.path.join(app.root_path, "..", "..", "frontend", "dist"))
    if os.path.isdir(dist):
        @app.get("/", defaults={"path": ""})
        @app.get("/<path:path>")
        def spa(path):
            if path.startswith("api/"):
                abort(404, "Not found")
            full = os.path.join(dist, path)
            if path and os.path.isfile(full):
                return send_from_directory(dist, path)
            return send_from_directory(dist, "index.html")

    with app.app_context():
        from . import models  # noqa: F401
        db.create_all()
    return app
