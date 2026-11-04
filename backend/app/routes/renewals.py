from flask import jsonify, request
from app.extensions import db
from app.models import RenewalRecord
from . import main

# ==============================================================================
# RENEWALS
# ==============================================================================
@main.route("/api/renewals", methods=["GET"])
def get_renewals():
    records = RenewalRecord.query.order_by(RenewalRecord.expiryDate.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/renewals", methods=["POST"])
def add_renewal():
    data = request.get_json() or {}
    record = RenewalRecord(
        assetOrPersonName=data.get("assetOrPersonName", ""),
        type=data.get("type", "Equipment TPI"),
        certificateNo=data.get("certificateNo", ""),
        issueDate=data.get("issueDate", ""),
        expiryDate=data.get("expiryDate", ""),
        status=data.get("status", "Due Soon"),
        remarks=data.get("remarks", "")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/renewals/<int:id>", methods=["PUT"])
def update_renewal(id):
    record = RenewalRecord.query.get(id)
    if not record:
        return jsonify({"error": "Renewal record not found"}), 404
    data = request.get_json() or {}
    for key, val in data.items():
        if hasattr(record, key) and key != "id":
            setattr(record, key, val)
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/renewals/<int:id>", methods=["DELETE"])
def delete_renewal(id):
    record = RenewalRecord.query.get(id)
    if not record:
        return jsonify({"error": "Renewal record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Renewal record deleted"}), 200

