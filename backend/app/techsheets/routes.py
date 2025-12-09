from flask import Blueprint, jsonify, request, abort
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models.band import BandUserRole
from app.models.techsheet import (
    TechSheet,
    TechSheetMember,
    GearItem,
    PatchChannel,
    StagePlot,
)
from app.models.person import Person

# 👇 NOM IMPORTANT : techsheets_bp (avec un "s" à la fin)
techsheets_bp = Blueprint("techsheets", __name__)


def _require_band_membership_by_band(band_id: int, user_id: int):
    membership = BandUserRole.query.filter_by(
        band_id=band_id, user_id=user_id
    ).first()
    if not membership:
        abort(403, description="You are not a member of this band")
    return membership


def _require_band_membership_by_techsheet(tech_sheet_id: int, user_id: int) -> TechSheet:
    tech = TechSheet.query.get_or_404(tech_sheet_id)
    _require_band_membership_by_band(tech.band_id, user_id)
    return tech


# --- Fiches techniques (par groupe) --- #

@techsheets_bp.get("/bands/<int:band_id>/techsheets")
@jwt_required()
def list_techsheets(band_id):
    user_id = int(get_jwt_identity())
    _require_band_membership_by_band(band_id, user_id)

    sheets = TechSheet.query.filter_by(band_id=band_id).order_by(
        TechSheet.created_at.desc()
    ).all()

    return jsonify([s.to_dict_basic() for s in sheets])


@techsheets_bp.post("/bands/<int:band_id>/techsheets")
@jwt_required()
def create_techsheet(band_id):
    user_id = int(get_jwt_identity())
    _require_band_membership_by_band(band_id, user_id)

    data = request.get_json() or {}
    name = data.get("name")

    if not name:
        return jsonify({"message": "name is required"}), 400

    tech = TechSheet(
        band_id=band_id,
        name=name,
        venue_name=data.get("venue_name"),
        stage_size=data.get("stage_size"),
        lodging_requirements=data.get("lodging_requirements"),
        food_requirements=data.get("food_requirements"),
        logistics_requirements=data.get("logistics_requirements"),
        other_requirements=data.get("other_requirements"),
    )

    db.session.add(tech)
    db.session.commit()

    return jsonify(tech.to_dict_basic()), 201


@techsheets_bp.get("/techsheets/<int:tech_sheet_id>")
@jwt_required()
def get_techsheet(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    members = [
        {
            **m.to_dict(),
            "person": m.person.to_dict() if m.person else None,
        }
        for m in tech.members
    ]
    gear = [g.to_dict() for g in tech.gear_items]
    patch = [p.to_dict() for p in tech.patch_channels]
    stage_plot = tech.stage_plot.to_dict() if tech.stage_plot else None

    data = tech.to_dict_basic()
    data.update(
        {
            "lodging_requirements": tech.lodging_requirements,
            "food_requirements": tech.food_requirements,
            "logistics_requirements": tech.logistics_requirements,
            "other_requirements": tech.other_requirements,
            "members": members,
            "gear_items": gear,
            "patch_channels": patch,
            "stage_plot": stage_plot,
        }
    )

    return jsonify(data)


@techsheets_bp.patch("/techsheets/<int:tech_sheet_id>")
@jwt_required()
def update_techsheet(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    data = request.get_json() or {}

    for field in [
        "name",
        "venue_name",
        "stage_size",
        "lodging_requirements",
        "food_requirements",
        "logistics_requirements",
        "other_requirements",
    ]:
        if field in data:
            setattr(tech, field, data[field])

    db.session.commit()
    return jsonify(tech.to_dict_basic())


# --- Members sur une fiche --- #

@techsheets_bp.get("/techsheets/<int:tech_sheet_id>/members")
@jwt_required()
def list_techsheet_members(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    result = [
        {
            **m.to_dict(),
            "person": m.person.to_dict() if m.person else None,
        }
        for m in tech.members
    ]
    return jsonify(result)


@techsheets_bp.post("/techsheets/<int:tech_sheet_id>/members")
@jwt_required()
def create_techsheet_member(tech_sheet_id):
    user_id = int(get_jwt_identity())

    techsheet = TechSheet.query.get_or_404(tech_sheet_id)
    band = techsheet.band

    # 🔹 Vérifier que l'utilisateur est bien membre du groupe
    membership = BandUserRole.query.filter_by(
        band_id=band.id,
        user_id=user_id,
    ).first()
    if not membership:
        return jsonify({"msg": "You are not a member of this band"}), 403

    data = request.get_json() or {}

    person_id = data.get("person_id")
    if not person_id:
        return jsonify({"msg": "Field 'person_id' is required"}), 400

    person = Person.query.get_or_404(person_id)
    if person.band_id != band.id:
        return jsonify({"msg": "This person does not belong to this band"}), 400

    existing = TechSheetMember.query.filter_by(
        tech_sheet_id=techsheet.id,
        person_id=person.id,
    ).first()
    if existing:
        return jsonify({"msg": "Member already attached to this techsheet"}), 400

    display_order = data.get("display_order")
    if display_order is not None and display_order != "":
        try:
            display_order = int(display_order)
        except (TypeError, ValueError):
            display_order = None
    else:
        display_order = None

    custom_role = (data.get("custom_role") or None) or None
    notes = (data.get("notes") or None) or None

    member_link = TechSheetMember(
        tech_sheet_id=techsheet.id,
        person_id=person.id,
        display_order=display_order,
        custom_role=custom_role,
        notes=notes,
    )

    db.session.add(member_link)
    db.session.commit()

    return jsonify(member_link.to_dict(include_person=True)), 201


# --- Matériel --- #

@techsheets_bp.get("/techsheets/<int:tech_sheet_id>/gear")
@jwt_required()
def list_gear(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    return jsonify([g.to_dict() for g in tech.gear_items])


@techsheets_bp.post("/techsheets/<int:tech_sheet_id>/gear")
@jwt_required()
def add_gear(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    data = request.get_json() or {}
    name = data.get("name")
    provided_by = data.get("provided_by")

    if not name or not provided_by:
        return jsonify({"message": "name and provided_by are required"}), 400

    item = GearItem(
        tech_sheet_id=tech.id,
        name=name,
        category=data.get("category"),
        quantity=data.get("quantity", 1),
        provided_by=provided_by,
        notes=data.get("notes"),
    )

    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 201


# --- Patch list --- #

@techsheets_bp.get("/techsheets/<int:tech_sheet_id>/patch")
@jwt_required()
def list_patch(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    return jsonify([p.to_dict() for p in tech.patch_channels])


@techsheets_bp.post("/techsheets/<int:tech_sheet_id>/patch")
@jwt_required()
def add_patch_channel(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    data = request.get_json() or {}
    channel_number = data.get("channel_number")
    source_name = data.get("source_name")

    if channel_number is None or source_name is None:
        return jsonify({"message": "channel_number and source_name are required"}), 400

    person_id = data.get("person_id")
    if person_id:
        person = Person.query.get(person_id)
        if not person or person.band_id != tech.band_id:
            return jsonify({"message": "invalid person_id for this band"}), 400

    patch = PatchChannel(
        tech_sheet_id=tech.id,
        channel_number=channel_number,
        source_name=source_name,
        mic_or_di=data.get("mic_or_di"),
        phantom_power=bool(data.get("phantom_power", False)),
        person_id=person_id,
        stage_position=data.get("stage_position"),
        notes=data.get("notes"),
    )

    db.session.add(patch)
    db.session.commit()
    return jsonify(patch.to_dict()), 201


# --- Stage plot --- #

@techsheets_bp.get("/techsheets/<int:tech_sheet_id>/stageplot")
@jwt_required()
def get_stageplot(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    if not tech.stage_plot:
        return jsonify(None)

    return jsonify(tech.stage_plot.to_dict())


@techsheets_bp.put("/techsheets/<int:tech_sheet_id>/stageplot")
@jwt_required()
def upsert_stageplot(tech_sheet_id):
    user_id = int(get_jwt_identity())
    tech = _require_band_membership_by_techsheet(tech_sheet_id, user_id)

    data = request.get_json() or {}

    plot = tech.stage_plot
    if not plot:
        plot = StagePlot(tech_sheet_id=tech.id)
        db.session.add(plot)

    for field in ["name", "width_units", "height_units", "image_path", "notes"]:
        if field in data:
            setattr(plot, field, data[field])

    if "layout_json" in data:
        import json

        value = data["layout_json"]
        if isinstance(value, (dict, list)):
            plot.layout_json = json.dumps(value)
        else:
            plot.layout_json = value

    db.session.commit()
    return jsonify(plot.to_dict())
