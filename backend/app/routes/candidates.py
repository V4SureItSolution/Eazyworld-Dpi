from flask import jsonify, request
from app.extensions import db
from app.models import Candidate
from . import main

# ==============================================================================
# REGISTRATION & CANDIDATES
# ==============================================================================
@main.route("/api/candidates", methods=["GET"])
def get_candidates():
    batch = request.args.get("batchNo")
    if batch and batch != "ALL":
        records = Candidate.query.filter_by(batchNo=batch).order_by(Candidate.id.desc()).all()
    else:
        records = Candidate.query.order_by(Candidate.id.desc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/candidates", methods=["POST"])
def add_candidate():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip().upper()
    if not name:
        return jsonify({"error": "Candidate name is required"}), 400

    new_id = (db.session.query(db.func.max(Candidate.id)).scalar() or 0) + 1
    reg_no = data.get("regNo") or f"EW-REG-{new_id:04d}"

    candidate = Candidate(
        regNo=reg_no,
        batchNo=data.get("batchNo", ""),
        name=name,
        company=(data.get("company") or "").strip().upper(),
        designation=(data.get("designation") or "").strip(),
        bloodGroup=data.get("bloodGroup", ""),
        aadharNo=data.get("aadharNo", ""),
        mobile=data.get("mobile", ""),
        email=data.get("email", ""),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(candidate)
    db.session.commit()
    return jsonify(candidate.to_dict()), 201

@main.route("/api/candidates/<int:id>", methods=["PUT"])
def update_candidate(id):
    candidate = Candidate.query.get(id)
    if not candidate:
        return jsonify({"error": "Candidate record not found"}), 404
    data = request.get_json() or {}
    for key, val in data.items():
        if hasattr(candidate, key) and key != "id":
            setattr(candidate, key, val)
    db.session.commit()
    return jsonify(candidate.to_dict()), 200

@main.route("/api/candidates/<int:id>", methods=["DELETE"])
def delete_candidate(id):
    candidate = Candidate.query.get(id)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
    db.session.delete(candidate)
    db.session.commit()
    return jsonify({"message": "Candidate deleted successfully"}), 200

