from flask import jsonify, request
from app.extensions import db
from app.models import Equipment
from . import main

# ==============================================================================
# EQUIPMENTS
# ==============================================================================
@main.route("/api/equipments", methods=["GET"])
def get_equipments():
    records = Equipment.query.order_by(Equipment.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/equipments", methods=["POST"])
def add_equipment():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip().upper()
    code = (data.get("code") or "").strip().upper()
    if not name or not code:
        return jsonify({"error": "Equipment name and code are required"}), 400

    next_mas_id = (db.session.query(db.func.max(Equipment.masId)).scalar() or 0) + 1
    record = Equipment(
        masId=next_mas_id,
        name=name,
        code=code,
        category=data.get("category", "Lifting Equipment"),
        checkpoints=int(data.get("checkpoints") or 0),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/equipments/<int:id>", methods=["PUT"])
def update_equipment(id):
    record = Equipment.query.get(id)
    if not record:
        return jsonify({"error": "Equipment not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        record.name = data["name"].strip().upper()
    if "code" in data:
        record.code = data["code"].strip().upper()
    if "category" in data:
        record.category = data["category"]
    if "checkpoints" in data:
        record.checkpoints = int(data["checkpoints"] or 0)
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/equipments/<int:id>", methods=["DELETE"])
def delete_equipment(id):
    record = Equipment.query.get(id)
    if not record:
        return jsonify({"error": "Equipment not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Equipment deleted"}), 200

