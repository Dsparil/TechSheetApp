from flask import url_for
from app.extensions import db

class Band(db.Model):
    __tablename__ = "bands"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    logo_path = db.Column(db.String(255), nullable=True)
    description = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    members = db.relationship(
        "BandUserRole",
        back_populates="band",
        cascade="all, delete-orphan"
    )

    def get_logo_url(self):
        if not self.logo_path:
            return None
        # endpoint = ta route pour servir les fichiers uploadés
        # adapte "main.uploaded_file" si besoin
        return url_for("uploaded_file", filename=self.logo_path, _external=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "created_at": self.created_at,
            "logo_url": self.get_logo_url(),
        }


class BandUserRole(db.Model):
    __tablename__ = "band_user_roles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    band_id = db.Column(db.Integer, db.ForeignKey("bands.id"), nullable=False)
    role = db.Column(db.String(50), nullable=False, default="admin")
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    user = db.relationship("User", back_populates="bands")
    band = db.relationship("Band", back_populates="members")
