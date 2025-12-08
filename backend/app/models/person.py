from app.extensions import db

class Person(db.Model):
    __tablename__ = "persons"

    id = db.Column(db.Integer, primary_key=True)
    band_id = db.Column(db.Integer, db.ForeignKey("bands.id"), nullable=False, index=True)

    full_name = db.Column(db.String(255), nullable=False)
    stage_role = db.Column(db.String(255), nullable=True)

    allergies = db.Column(db.Text, nullable=True)
    disability = db.Column(db.Text, nullable=True)

    is_active = db.Column(db.Boolean, nullable=False, default=True)
    photo_path = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    is_vegetarian = db.Column(db.Boolean, default=False, nullable=False)
    is_vegan = db.Column(db.Boolean, default=False, nullable=False)

    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(
        db.DateTime,
        server_default=db.func.now(),
        onupdate=db.func.now()
    )

    band = db.relationship(
        "Band",
        backref=db.backref("persons", lazy="dynamic")
    )

    def to_dict(self):
        return {
            "id": self.id,
            "band_id": self.band_id,
            "full_name": self.full_name,
            "stage_role": self.stage_role,
            "allergies": self.allergies,
            "disability": self.disability,
            "is_active": self.is_active,
            "is_vegetarian": self.is_vegetarian,
            "is_vegan": self.is_vegan,
            "photo_path": self.photo_path,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
