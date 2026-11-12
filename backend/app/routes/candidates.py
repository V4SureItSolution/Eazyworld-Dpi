from flask import jsonify, request
from sqlalchemy.exc import IntegrityError
from app.extensions import db
from app.models import Candidate
from . import main

def _generate_unique_reg_no():
    next_num = (db.session.query(db.func.max(Candidate.id)).scalar() or 0) + 1
    while True:
        candidate_reg = f"EW-REG-{next_num:04d}"
        if not Candidate.query.filter_by(regNo=candidate_reg).first():
            return candidate_reg
        next_num += 1

# ==============================================================================
# REGISTRATION & CANDIDATES
# ==============================================================================
@main.route("/api/candidates", methods=["GET"])
def get_candidates():
    batch = (request.args.get("batchNo") or "").strip()
    if batch and batch not in ("ALL", "Select a batch number"):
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

    reg_no = (data.get("regNo") or "").strip().upper()
    if reg_no:
        if Candidate.query.filter_by(regNo=reg_no).first():
            return jsonify({"error": f"Registration No '{reg_no}' already exists"}), 409
    else:
        reg_no = _generate_unique_reg_no()

    candidate = Candidate(
        regNo=reg_no,
        batchNo=(data.get("batchNo") or "").strip(),
        name=name,
        company=(data.get("company") or "").strip().upper(),
        designation=(data.get("designation") or "").strip(),
        bloodGroup=(data.get("bloodGroup") or "").strip(),
        aadharNo=(data.get("aadharNo") or "").strip(),
        mobile=(data.get("mobile") or "").strip(),
        email=(data.get("email") or "").strip(),
        status=(data.get("status") or "Active").strip() or "Active",
        date=(data.get("date") or "").strip() or "01/09/2026"
    )
    try:
        db.session.add(candidate)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "A candidate with this Registration No already exists"}), 409

    return jsonify(candidate.to_dict()), 201

@main.route("/api/candidates/<int:id>", methods=["PUT"])
def update_candidate(id):
    candidate = Candidate.query.get(id)
    if not candidate:
        return jsonify({"error": "Candidate record not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        cleaned_name = (data.get("name") or "").strip().upper()
        if not cleaned_name:
            return jsonify({"error": "Candidate name is required"}), 400
        candidate.name = cleaned_name
    if "regNo" in data:
        cleaned_reg = (data.get("regNo") or "").strip().upper()
        if not cleaned_reg:
            return jsonify({"error": "Registration No cannot be empty"}), 400
        existing = Candidate.query.filter(Candidate.regNo == cleaned_reg, Candidate.id != id).first()
        if existing:
            return jsonify({"error": f"Registration No '{cleaned_reg}' already exists"}), 409
        candidate.regNo = cleaned_reg

    for key in ("batchNo", "company", "designation", "bloodGroup", "aadharNo", "mobile", "email", "status", "date"):
        if key in data:
            val = (data[key] or "").strip() if isinstance(data[key], str) else data[key]
            if key == "company" and isinstance(val, str):
                val = val.upper()
            setattr(candidate, key, val)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Failed to update candidate due to duplicate Registration No"}), 409
    return jsonify(candidate.to_dict()), 200

@main.route("/api/candidates/<int:id>", methods=["DELETE"])
def delete_candidate(id):
    candidate = Candidate.query.get(id)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
    db.session.delete(candidate)
    db.session.commit()
    return jsonify({"message": "Candidate deleted successfully"}), 200

