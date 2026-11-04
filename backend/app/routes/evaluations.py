import json
from flask import jsonify, request
from app.extensions import db
from app.models import EvaluationRecord
from . import main

# ==============================================================================
# EVALUATION RECORDS
# ==============================================================================
@main.route("/api/evaluations-list", methods=["GET"])
def get_evaluations_list():
    records = EvaluationRecord.query.order_by(EvaluationRecord.id.desc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/evaluations-list", methods=["POST"])
def add_evaluation_record():
    data = request.get_json() or {}
    record = EvaluationRecord(
        formTitle=data.get("formTitle", "SAFE OPERATION EVALUATION"),
        operator=data.get("operator", "Trainee"),
        evaluationDate=data.get("evaluationDate", "2026-04-10"),
        equipment=data.get("equipment", ""),
        score=data.get("score", "Pass"),
        result=data.get("result", "Competent"),
        details_json=json.dumps(data.get("details", {}))
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

