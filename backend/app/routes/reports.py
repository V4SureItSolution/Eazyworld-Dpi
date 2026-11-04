from flask import jsonify
from app.models import (
    User,
    BatchNo,
    TrainingTitle,
    Equipment,
    TpiInspection,
    RenewalRecord
)
from . import main

# ==============================================================================
# REPORTS & DASHBOARD SUMMARY
# ==============================================================================
@main.route("/api/reports/summary", methods=["GET"])
def get_dashboard_summary():
    user_count = User.query.count()
    batch_count = BatchNo.query.count()
    titles_count = TrainingTitle.query.count()
    equipments_count = Equipment.query.count()
    inspections_count = TpiInspection.query.count()
    renewals_due = RenewalRecord.query.filter(RenewalRecord.status.in_(["Due Soon", "Expired"])).count()

    return jsonify({
        "totalUsers": user_count,
        "totalBatches": batch_count,
        "totalTrainings": titles_count,
        "totalEquipments": equipments_count,
        "totalInspections": inspections_count,
        "renewalsDue": renewals_due
    }), 200

