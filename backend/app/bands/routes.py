from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os

from app.extensions import db
from app.models.band import Band, BandUserRole

bands_bp = Blueprint("bands", __name__)

ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

def _allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS
    )


@bands_bp.get("/")
@jwt_required()
def list_bands():
    user_id = int(get_jwt_identity())

    memberships = BandUserRole.query.filter_by(user_id=user_id).all()
    bands = []

    for m in memberships:
        band = m.band
        if not band:
            continue
        
        band_data = band.to_dict()
        band_data["role"] = m.role

        bands.append(band_data)

    return jsonify(bands)


@bands_bp.post("/")
@jwt_required()
def create_band():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    name = data.get("name")
    description = data.get("description")

    if not name:
        return jsonify({"message": "name is required"}), 400

    band = Band(name=name, description=description)
    db.session.add(band)
    db.session.flush()  # pour avoir band.id avant commit

    membership = BandUserRole(user_id=user_id, band_id=band.id, role="admin")
    db.session.add(membership)
    db.session.commit()

    return jsonify({
        "id": band.id,
        "name": band.name,
        "description": band.description,
        "role": "admin",
    }), 201


@bands_bp.post("/<int:band_id>/logo")
@jwt_required()
def upload_band_logo(band_id):
    user_id = int(get_jwt_identity())

    membership = BandUserRole.query.filter_by(
        band_id=band_id, user_id=user_id
    ).first()
    if not membership:
        return jsonify({"message": "You are not a member of this band"}), 403

    if "file" not in request.files:
        return jsonify({"message": "file is required"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"message": "empty filename"}), 400

    if not _allowed_file(file.filename):
        return jsonify({"message": "invalid file type"}), 400

    band = Band.query.get_or_404(band_id)

    filename = secure_filename(file.filename)
    ext = filename.rsplit(".", 1)[1].lower()
    new_filename = f"band_{band.id}_logo.{ext}"

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    bands_dir = os.path.join(upload_folder, "bands")
    os.makedirs(bands_dir, exist_ok=True)

    filepath = os.path.join(bands_dir, new_filename)
    file.save(filepath)

    # chemin relatif pour construction d'URL
    band.logo_path = f"bands/{new_filename}"
    db.session.commit()

    return jsonify({
        "id": band.id,
        "name": band.name,
        "logo_url": f"/uploads/{band.logo_path}"
    })
