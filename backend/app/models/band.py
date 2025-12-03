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


class BandUserRole(db.Model):
    __tablename__ = "band_user_roles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    band_id = db.Column(db.Integer, db.ForeignKey("bands.id"), nullable=False)
    role = db.Column(db.String(50), nullable=False, default="admin")
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    user = db.relationship("User", back_populates="bands")
    band = db.relationship("Band", back_populates="members")
