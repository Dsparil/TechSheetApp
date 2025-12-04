import os

# Chemin racine du backend (dossier "backend/app/..")
BASE_DIR = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))

class Config:
    SQLALCHEMY_DATABASE_URI = os.getenv("SQLALCHEMY_DATABASE_URI")
    SQLALCHEMY_TRACK_MODIFICATIONS = os.getenv(
        "SQLALCHEMY_TRACK_MODIFICATIONS",
        "False"
    ) == "True"

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret")
    JSON_SORT_KEYS = False

    # Dossier où on stocke les fichiers uploadés (logos, photos, stageplots…)
    UPLOAD_FOLDER = os.getenv(
        "UPLOAD_FOLDER",
        os.path.join(BASE_DIR, "uploads")
    )

    # Taille max d’un upload : 16 Mo
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024
