import os

class Config:
    SQLALCHEMY_DATABASE_URI = os.getenv("SQLALCHEMY_DATABASE_URI")
    SQLALCHEMY_TRACK_MODIFICATIONS = os.getenv("SQLALCHEMY_TRACK_MODIFICATIONS", "False") == "True"
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret")
    JSON_SORT_KEYS = False
