from flask import Blueprint, jsonify, request, abort, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os

from app.extensions import db
from app.models.band import BandUserRole
from app.models.person import Person

members_bp = Blueprint("members", __name__)

ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

def _allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS
    )


def _require_band_membership(band_id: int, user_id: int):
    membership = BandUserRole.query.filter_by(
        band_id=band_id, user_id=user_id
    ).first()
    if not membership:
        abort(403, description="You are not a member of this band")
    return membership


@members_bp.get("/bands/<int:band_id>/members")
@jwt_required()
def list_members(band_id):
    user_id = int(get_jwt_identity())
    _require_band_membership(band_id, user_id)

    include_inactive = (
        request.args.get("include_inactive", "false").lower() == "true"
    )

    query = Person.query.filter_by(band_id=band_id)
    if not include_inactive:
        query = query.filter_by(is_active=True)

    persons = query.order_by(Person.full_name.asc()).all()
    return jsonify([p.to_dict() for p in persons])


@members_bp.post("/bands/<int:band_id>/members")
@jwt_required()
def create_member(band_id):
    user_id = int(get_jwt_identity())
    _require_band_membership(band_id, user_id)

    data = request.get_json() or {}
    full_name = data.get("full_name")
    stage_role = data.get("stage_role")

    if not full_name:
        return jsonify({"message": "full_name is required"}), 400

    person = Person(
        band_id=band_id,
        full_name=full_name,
        stage_role=stage_role,
        allergies=data.get("allergies"),
        disability=data.get("disability"),
        is_active=data.get("is_active", True),
        is_vegetarian=bool(data.get("is_vegetarian", False)),
        is_vegan=bool(data.get("is_vegan", False)),
        notes=data.get("notes"),
    )

    # Option logique : si vegan → alors forcément végétarien
    if person.is_vegan and not person.is_vegetarian:
        person.is_vegetarian = True

    db.session.add(person)
    db.session.commit()

    return jsonify(person.to_dict()), 201


@members_bp.patch("/members/<int:person_id>")
@jwt_required()
def update_member(person_id):
    user_id = int(get_jwt_identity())
    person = Person.query.get_or_404(person_id)

    _require_band_membership(person.band_id, user_id)

    data = request.get_json() or {}

    for field in ["full_name", "stage_role", "allergies", "disability", "notes", "is_active", "is_vegetarian", "is_vegan"]:
        if field in data:
            setattr(person, field, data[field])

    if "is_active" in data:
        person.is_active = bool(data["is_active"])

    db.session.commit()
    return jsonify(person.to_dict())


@members_bp.post("/members/<int:person_id>/archive")
@jwt_required()
def archive_member(person_id):
    user_id = int(get_jwt_identity())
    person = Person.query.get_or_404(person_id)

    _require_band_membership(person.band_id, user_id)

    person.is_active = False
    db.session.commit()
    return jsonify(person.to_dict())


@members_bp.post("/members/<int:person_id>/photo")
@jwt_required()
def upload_member_photo(person_id):
    user_id = int(get_jwt_identity())
    person = Person.query.get_or_404(person_id)

    _require_band_membership(person.band_id, user_id)

    if "file" not in request.files:
        return jsonify({"message": "file is required"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"message": "empty filename"}), 400

    if not _allowed_file(file.filename):
        return jsonify({"message": "invalid file type"}), 400

    filename = secure_filename(file.filename)
    ext = filename.rsplit(".", 1)[1].lower()
    new_filename = f"person_{person.id}_photo.{ext}"

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    persons_dir = os.path.join(upload_folder, "persons")
    os.makedirs(persons_dir, exist_ok=True)

    filepath = os.path.join(persons_dir, new_filename)
    file.save(filepath)

    person.photo_path = f"persons/{new_filename}"
    db.session.commit()

    data = person.to_dict()
    data["photo_url"] = f"/uploads/{person.photo_path}"

    return jsonify(data)
