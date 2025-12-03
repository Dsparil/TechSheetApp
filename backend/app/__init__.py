from flask import Flask, jsonify
from .config import Config
from .extensions import init_extensions
from .auth.routes import auth_bp
from .bands.routes import bands_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # init db, migrate, jwt
    init_extensions(app)

    # routes simples
    @app.get("/api/health")
    def health():
        return jsonify({"status": "Yeah !"})

    # blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(bands_bp, url_prefix="/api/bands")

    return app
