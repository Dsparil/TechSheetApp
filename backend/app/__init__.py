from flask import Flask, jsonify, send_from_directory
from .config import Config
from .extensions import init_extensions
from .auth.routes import auth_bp
from .bands.routes import bands_bp
from .members.routes import members_bp
from .techsheets.routes import techsheets_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    init_extensions(app)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    # servir les fichiers uploadés
    @app.get("/uploads/<path:filename>")
    def uploaded_file(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(bands_bp, url_prefix="/api/bands")

    # nouveaux blueprints
    app.register_blueprint(members_bp, url_prefix="/api")
    app.register_blueprint(techsheets_bp, url_prefix="/api")

    return app
