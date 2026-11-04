from flask import jsonify, request
from app.extensions import db
from app.models import (
    TrainingTitle,
    BatchNo,
    OrganizationDetail,
    CompanyInfo,
    Trainer,
    WorkLocation,
    Project,
    DrivingLicense
)
from . import main

# ==============================================================================
# MASTER ENTRY: 1. TRAINING TITLES
# ==============================================================================
@main.route("/api/training-titles", methods=["GET"])
def get_training_titles():
    records = TrainingTitle.query.order_by(TrainingTitle.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/training-titles", methods=["POST"])
def add_training_title():
    data = request.get_json() or {}
    title = (data.get("title") or "").strip().upper()
    if not title:
        return jsonify({"error": "Training Title is required"}), 400

    next_mas_id = (db.session.query(db.func.max(TrainingTitle.masId)).scalar() or 13) + 1
    record = TrainingTitle(
        masId=next_mas_id,
        title=title,
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/training-titles/<int:id>", methods=["PUT"])
def update_training_title(id):
    record = TrainingTitle.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "title" in data:
        record.title = data["title"].strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/training-titles/<int:id>", methods=["DELETE"])
def delete_training_title(id):
    record = TrainingTitle.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Training title deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 2. BATCH NUMBERS
# ==============================================================================
@main.route("/api/batch-nos", methods=["GET"])
def get_batch_nos():
    records = BatchNo.query.order_by(BatchNo.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/batch-nos", methods=["POST"])
def add_batch_no():
    data = request.get_json() or {}
    batch_no = (data.get("batchNo") or "").strip().upper()
    if not batch_no:
        return jsonify({"error": "Batch No is required"}), 400

    next_mas_id = (db.session.query(db.func.max(BatchNo.masId)).scalar() or 9100) + 1
    record = BatchNo(
        masId=next_mas_id,
        batchNo=batch_no,
        city=(data.get("city") or "").strip().upper(),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/batch-nos/<int:id>", methods=["PUT"])
def update_batch_no(id):
    record = BatchNo.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "batchNo" in data:
        record.batchNo = data["batchNo"].strip().upper()
    if "city" in data:
        record.city = data["city"].strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/batch-nos/<int:id>", methods=["DELETE"])
def delete_batch_no(id):
    record = BatchNo.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Batch number deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 3. ORGANIZATION DETAILS
# ==============================================================================
@main.route("/api/organization-details", methods=["GET"])
def get_organization_details():
    records = OrganizationDetail.query.order_by(OrganizationDetail.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/organization-details", methods=["POST"])
def add_organization_detail():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip().upper()
    if not name:
        return jsonify({"error": "Organization name is required"}), 400

    next_mas_id = (db.session.query(db.func.max(OrganizationDetail.masId)).scalar() or 13) + 1
    record = OrganizationDetail(
        masId=next_mas_id,
        name=name,
        code=(data.get("code") or "").strip().upper(),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/organization-details/<int:id>", methods=["PUT"])
def update_organization_detail(id):
    record = OrganizationDetail.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        record.name = data["name"].strip().upper()
    if "code" in data:
        record.code = data["code"].strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/organization-details/<int:id>", methods=["DELETE"])
def delete_organization_detail(id):
    record = OrganizationDetail.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Organization detail deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 4. COMPANY INFO
# ==============================================================================
@main.route("/api/company-info", methods=["GET"])
def get_company_info():
    records = CompanyInfo.query.order_by(CompanyInfo.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/company-info", methods=["POST"])
def add_company_info():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Company name is required"}), 400

    record = CompanyInfo(
        name=name,
        code=(data.get("code") or "").strip(),
        status=data.get("status", "Active")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/company-info/<int:id>", methods=["PUT"])
def update_company_info(id):
    record = CompanyInfo.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        record.name = data["name"].strip()
    if "code" in data:
        record.code = data["code"].strip()
    if "status" in data:
        record.status = data["status"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/company-info/<int:id>", methods=["DELETE"])
def delete_company_info(id):
    record = CompanyInfo.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Company info deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 5. TRAINERS
# ==============================================================================
@main.route("/api/trainers", methods=["GET"])
def get_trainers():
    records = Trainer.query.order_by(Trainer.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/trainers", methods=["POST"])
def add_trainer():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip().upper()
    if not name:
        return jsonify({"error": "Trainer name is required"}), 400

    next_mas_id = (db.session.query(db.func.max(Trainer.masId)).scalar() or 0) + 1
    record = Trainer(
        masId=next_mas_id,
        name=name,
        code=(data.get("code") or "").strip().upper(),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/trainers/<int:id>", methods=["PUT"])
def update_trainer(id):
    record = Trainer.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        record.name = data["name"].strip().upper()
    if "code" in data:
        record.code = data["code"].strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/trainers/<int:id>", methods=["DELETE"])
def delete_trainer(id):
    record = Trainer.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Trainer deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 6. WORK LOCATIONS
# ==============================================================================
@main.route("/api/work-locations", methods=["GET"])
def get_work_locations():
    records = WorkLocation.query.order_by(WorkLocation.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/work-locations", methods=["POST"])
def add_work_location():
    data = request.get_json() or {}
    loc_name = (data.get("locationName") or data.get("name") or "").strip().upper()
    if not loc_name:
        return jsonify({"error": "Work Location name is required"}), 400

    next_mas_id = (db.session.query(db.func.max(WorkLocation.masId)).scalar() or 0) + 1
    record = WorkLocation(
        masId=next_mas_id,
        locationName=loc_name,
        contractNo=(data.get("contractNo") or data.get("code") or "-").strip().upper(),
        incharge=(data.get("incharge") or "").strip().upper(),
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/work-locations/<int:id>", methods=["PUT"])
def update_work_location(id):
    record = WorkLocation.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "locationName" in data or "name" in data:
        record.locationName = (data.get("locationName") or data.get("name")).strip().upper()
    if "contractNo" in data or "code" in data:
        record.contractNo = (data.get("contractNo") or data.get("code")).strip().upper()
    if "incharge" in data:
        record.incharge = data["incharge"].strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/work-locations/<int:id>", methods=["DELETE"])
def delete_work_location(id):
    record = WorkLocation.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Work location deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 7. PROJECTS
# ==============================================================================
@main.route("/api/projects", methods=["GET"])
def get_projects():
    records = Project.query.order_by(Project.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/projects", methods=["POST"])
def add_project():
    data = request.get_json() or {}
    proj_name = (data.get("projectName") or data.get("name") or "").strip().upper()
    if not proj_name:
        return jsonify({"error": "Project name is required"}), 400

    next_mas_id = (db.session.query(db.func.max(Project.masId)).scalar() or 0) + 1
    record = Project(
        masId=next_mas_id,
        projectName=proj_name,
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/projects/<int:id>", methods=["PUT"])
def update_project(id):
    record = Project.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "projectName" in data or "name" in data:
        record.projectName = (data.get("projectName") or data.get("name")).strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/projects/<int:id>", methods=["DELETE"])
def delete_project(id):
    record = Project.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Project deleted"}), 200

# ==============================================================================
# MASTER ENTRY: 8. DRIVING LICENSES
# ==============================================================================
@main.route("/api/driving-licenses", methods=["GET"])
def get_driving_licenses():
    records = DrivingLicense.query.order_by(DrivingLicense.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/driving-licenses", methods=["POST"])
def add_driving_license():
    data = request.get_json() or {}
    lic_type = (data.get("type") or data.get("name") or "").strip().upper()
    if not lic_type:
        return jsonify({"error": "Driving license category is required"}), 400

    next_mas_id = (db.session.query(db.func.max(DrivingLicense.masId)).scalar() or 0) + 1
    record = DrivingLicense(
        masId=next_mas_id,
        type=lic_type,
        status=data.get("status", "Active"),
        date=data.get("date", "01/09/2026")
    )
    db.session.add(record)
    db.session.commit()
    return jsonify(record.to_dict()), 201

@main.route("/api/driving-licenses/<int:id>", methods=["PUT"])
def update_driving_license(id):
    record = DrivingLicense.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    if "type" in data or "name" in data:
        record.type = (data.get("type") or data.get("name")).strip().upper()
    if "status" in data:
        record.status = data["status"]
    if "date" in data:
        record.date = data["date"]
    db.session.commit()
    return jsonify(record.to_dict()), 200

@main.route("/api/driving-licenses/<int:id>", methods=["DELETE"])
def delete_driving_license(id):
    record = DrivingLicense.query.get(id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Driving license category deleted"}), 200

