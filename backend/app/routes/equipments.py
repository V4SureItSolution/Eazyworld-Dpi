from flask import jsonify, request
from app.extensions import db
from app.models import Equipment, Checklist
from . import main

# ==============================================================================
# EQUIPMENTS & CHECKLISTS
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

@main.route("/api/checklists", methods=["GET"])
def get_checklists():
    eq_code = request.args.get("equipmentCode")
    if eq_code and eq_code != "ALL":
        records = Checklist.query.filter_by(equipmentCode=eq_code).order_by(Checklist.id.asc()).all()
    else:
        records = Checklist.query.order_by(Checklist.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/checklists", methods=["POST"])
def add_checklist():
    data = request.get_json() or {}
    checkpoint_title = (data.get("checkpointTitle") or "").strip()
    equipment_code = (data.get("equipmentCode") or "").strip().upper()
    if not checkpoint_title or not equipment_code:
        return jsonify({"error": "Checkpoint Title and Equipment Code are required"}), 400

    next_mas_id = (db.session.query(db.func.max(Checklist.masId)).scalar() or 100) + 1
    record = Checklist(
        masId=next_mas_id,
        equipmentCode=equipment_code,
        equipmentName=data.get("equipmentName", ""),
        checkpointTitle=checkpoint_title,
        checkType=data.get("checkType", "Visual & Functional"),
        inspectionCriteria=data.get("inspectionCriteria", ""),
        severity=data.get("severity", "Critical"),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/checklists/<int:id>", methods=["PUT"])
def update_checklist(id):
    record = Checklist.query.get(id)
    if not record:
        return jsonify({"error": "Checklist not found"}), 404
    data = request.get_json() or {}
    for key, val in data.items():
        if hasattr(record, key) and key != "id":
            setattr(record, key, val)
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/checklists/<int:id>", methods=["DELETE"])
def delete_checklist(id):
    record = Checklist.query.get(id)
    if not record:
        return jsonify({"error": "Checklist not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Checklist deleted"}), 200

