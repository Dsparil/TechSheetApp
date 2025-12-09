from app.extensions import db


class TechSheet(db.Model):
    __tablename__ = "tech_sheets"

    id = db.Column(db.Integer, primary_key=True)
    band_id = db.Column(db.Integer, db.ForeignKey("bands.id"), nullable=False, index=True)

    name = db.Column(db.String(255), nullable=False)
    venue_name = db.Column(db.String(255), nullable=True)
    stage_size = db.Column(db.String(255), nullable=True)

    lodging_requirements = db.Column(db.Text, nullable=True)
    food_requirements = db.Column(db.Text, nullable=True)
    logistics_requirements = db.Column(db.Text, nullable=True)
    other_requirements = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(
        db.DateTime,
        server_default=db.func.now(),
        onupdate=db.func.now(),
    )
    last_generated_at = db.Column(db.DateTime, nullable=True)

    band = db.relationship(
        "Band",
        backref=db.backref("tech_sheets", lazy="dynamic"),
    )

    members = db.relationship(
        "TechSheetMember",
        back_populates="tech_sheet",
        cascade="all, delete-orphan",
    )
    gear_items = db.relationship(
        "GearItem",
        back_populates="tech_sheet",
        cascade="all, delete-orphan",
    )
    patch_channels = db.relationship(
        "PatchChannel",
        back_populates="tech_sheet",
        cascade="all, delete-orphan",
    )
    stage_plot = db.relationship(
        "StagePlot",
        back_populates="tech_sheet",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def to_dict_basic(self):
        return {
            "id": self.id,
            "band_id": self.band_id,
            "name": self.name,
            "venue_name": self.venue_name,
            "stage_size": self.stage_size,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "last_generated_at": self.last_generated_at.isoformat()
            if self.last_generated_at
            else None,
        }


class TechSheetMember(db.Model):
    __tablename__ = "tech_sheet_members"

    id = db.Column(db.Integer, primary_key=True)
    tech_sheet_id = db.Column(
        db.Integer,
        db.ForeignKey("tech_sheets.id"),
        nullable=False,
    )
    person_id = db.Column(
        db.Integer,
        db.ForeignKey("persons.id"),
        nullable=False,
    )

    display_order = db.Column(db.Integer, nullable=True)
    custom_role = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    tech_sheet = db.relationship("TechSheet", back_populates="members")
    person = db.relationship("Person", backref="tech_sheet_members")

    def to_dict(self, include_person: bool = False):
        data = {
            "id": self.id,
            "techsheet_id": self.tech_sheet_id,
            "person_id": self.person_id,
            "display_order": self.display_order,
            "custom_role": self.custom_role,
            "notes": self.notes,
        }
        if include_person and self.person:
            data["person"] = self.person.to_dict()
        return data


class GearItem(db.Model):
    __tablename__ = "gear_items"

    id = db.Column(db.Integer, primary_key=True)
    tech_sheet_id = db.Column(
        db.Integer,
        db.ForeignKey("tech_sheets.id"),
        nullable=False,
    )

    name = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(255), nullable=True)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    provided_by = db.Column(db.String(50), nullable=False)  # "band" ou "venue"
    notes = db.Column(db.Text, nullable=True)

    tech_sheet = db.relationship("TechSheet", back_populates="gear_items")

    def to_dict(self):
        return {
            "id": self.id,
            "tech_sheet_id": self.tech_sheet_id,
            "name": self.name,
            "category": self.category,
            "quantity": self.quantity,
            "provided_by": self.provided_by,
            "notes": self.notes,
        }


class PatchChannel(db.Model):
    __tablename__ = "patch_channels"

    id = db.Column(db.Integer, primary_key=True)
    tech_sheet_id = db.Column(
        db.Integer,
        db.ForeignKey("tech_sheets.id"),
        nullable=False,
    )

    channel_number = db.Column(db.Integer, nullable=False)
    source_name = db.Column(db.String(255), nullable=False)
    mic_or_di = db.Column(db.String(255), nullable=True)
    phantom_power = db.Column(db.Boolean, nullable=False, default=False)

    person_id = db.Column(
        db.Integer,
        db.ForeignKey("persons.id"),
        nullable=True,
    )
    stage_position = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    tech_sheet = db.relationship("TechSheet", back_populates="patch_channels")
    person = db.relationship("Person", backref="patch_channels")

    def to_dict(self):
        return {
            "id": self.id,
            "tech_sheet_id": self.tech_sheet_id,
            "channel_number": self.channel_number,
            "source_name": self.source_name,
            "mic_or_di": self.mic_or_di,
            "phantom_power": self.phantom_power,
            "person_id": self.person_id,
            "stage_position": self.stage_position,
            "notes": self.notes,
        }


class StagePlot(db.Model):
    __tablename__ = "stage_plots"

    id = db.Column(db.Integer, primary_key=True)
    tech_sheet_id = db.Column(
        db.Integer,
        db.ForeignKey("tech_sheets.id"),
        nullable=False,
        unique=True,  # 1 plan par fiche
    )

    name = db.Column(db.String(255), nullable=True)
    width_units = db.Column(db.Integer, nullable=True)
    height_units = db.Column(db.Integer, nullable=True)

    # on peut passer à un type JSON si tu actives ça côté MariaDB
    layout_json = db.Column(db.Text, nullable=True)
    image_path = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    tech_sheet = db.relationship("TechSheet", back_populates="stage_plot")

    def to_dict(self):
        return {
            "id": self.id,
            "tech_sheet_id": self.tech_sheet_id,
            "name": self.name,
            "width_units": self.width_units,
            "height_units": self.height_units,
            "layout_json": self.layout_json,
            "image_path": self.image_path,
            "notes": self.notes,
        }
