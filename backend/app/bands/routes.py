from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models.band import Band, BandUserRole

bands_bp = Blueprint("bands", __name__)

@bands_bp.get("/")
@jwt_required()
def list_bands():
    user_id = int(get_jwt_identity())

    memberships = BandUserRole.query.filter_by(user_id=user_id).all()
    bands = [
        {
            "id": m.band.id,
            "name": m.band.name,
            "description": m.band.description,
            "role": m.role,
        }
        for m in memberships
    ]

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
