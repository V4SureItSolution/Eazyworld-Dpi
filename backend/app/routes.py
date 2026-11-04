import json
from flask import Blueprint, jsonify, request
from app.extensions import db
from app.models import (
    User, TrainingTitle, BatchNo, OrganizationDetail, CompanyInfo,
    Trainer, WorkLocation, Project, DrivingLicense, Candidate,
    Equipment, Checklist, TpiInspection, EvaluationRecord, RenewalRecord
)

main = Blueprint("main", __name__)

# ==============================================================================
# TPI MASTER TEMPLATES (Pre-configured checklist schemas)
# ==============================================================================
TPI_TEMPLATES = {
    "fall_arrester": {
        "id": "fall_arrester",
        "name": "Fall Arrester",
        "documentTitle": "Checklist for Fall Arrester",
        "documentNo": "EW/TPI/CHK/01",
        "revision": "00",
        "effectiveDate": "2026-01-01",
        "fields": [
            {"key": "batchNo", "label": "Batch No.", "type": "text", "placeholder": "e.g. FA-BT-2024-91"},
            {"key": "mfgDate", "label": "Date of MFG / First Taken in to use", "type": "date"},
            {"key": "wireRopeLengthDia", "label": "Wire Rope Length & Dia", "type": "text", "placeholder": "e.g. 10 Mtr / 4.8 mm"},
            {"key": "tensileStrength", "label": "Tensile Strength / Material", "type": "text", "placeholder": "e.g. 15 kN / Galvanized Steel"},
            {"key": "hookType", "label": "Hook Type", "type": "select", "options": ["Scaffolding Hook", "Snap Hook", "Carbiner Hook"]}
        ],
        "checkpoints": [
            {"sNo": 1, "checkpoint": "Identification of Equipment"},
            {"sNo": 2, "checkpoint": "Structural integrity (No cracks, dents, deformation, corrosion, missing components)"},
            {"sNo": 3, "checkpoint": "Locking mechanism"},
            {"sNo": 4, "checkpoint": "Anchor Connector — No slippage or Missing parts"},
            {"sNo": 5, "checkpoint": "Lifeline extends and retracts smoothly through full length without kinks or broken strands"},
            {"sNo": 6, "checkpoint": "Hooks condition & safety latch"},
            {"sNo": 7, "checkpoint": "Chemical effect / color fading"},
            {"sNo": 8, "checkpoint": "Heat Damage"},
            {"sNo": 9, "checkpoint": "Connectors not stretched or modified"},
            {"sNo": 10, "checkpoint": "Age / service life within standard"}
        ]
    },
    "shackle": {
        "id": "shackle",
        "name": "Shackle",
        "documentTitle": "Checklist for Shackle",
        "documentNo": "EW/TPI/CHK/02",
        "revision": "00",
        "effectiveDate": "2026-01-01",
        "fields": [
            {"key": "shackleType", "label": "Shackle Type", "type": "select", "options": ["D shackle", "Bow Shackle"]},
            {"key": "shankPinDia", "label": "Shank Diameter / Pin Diameter", "type": "text", "placeholder": "e.g. 22 mm / 25 mm"},
            {"key": "pinType", "label": "Pin Type", "type": "select", "options": ["Screw Type", "Bolt and Nut Type"]},
            {"key": "capacity", "label": "Capacity of Shackle", "type": "text", "placeholder": "e.g. 4.75 Ton WLL"},
            {"key": "mfgDate", "label": "Date of MFG", "type": "date"}
        ],
        "checkpoints": [
            {"sNo": 1, "checkpoint": "Any Cracks or Shape Change"},
            {"sNo": 2, "checkpoint": "Any Modification (e.g. Welding Evidence)"},
            {"sNo": 3, "checkpoint": "Any Parts Missing"},
            {"sNo": 4, "checkpoint": "Wear less than 10 percent of original dimensions"},
            {"sNo": 5, "checkpoint": "Manufacturer trademark and WLL markings legible"},
            {"sNo": 6, "checkpoint": "No excessive pitting, corrosion, nicks or gouges"},
            {"sNo": 7, "checkpoint": "No indication of heat damage"},
            {"sNo": 8, "checkpoint": "Load bearing components not bent, twisted, or distorted"},
            {"sNo": 9, "checkpoint": "Load pins straight with undamaged threads"}
        ]
    },
    "wire_rope_sling": {
        "id": "wire_rope_sling",
        "name": "Wire Rope Sling",
        "documentTitle": "Checklist for Wire Rope Sling",
        "documentNo": "EW/TPI/CHK/03",
        "revision": "00",
        "effectiveDate": "2026-01-01",
        "fields": [
            {"key": "wireRopeDiaLengthCapacity", "label": "Wire rope Diameter and Length / Capacity", "type": "text", "placeholder": "e.g. 18 mm × 6 Mtr / 5.5 Ton"},
            {"key": "layAndConstruction", "label": "Type of Lay & Type of Construction", "type": "text", "placeholder": "e.g. Right Regular Lay / 6x36 IWRC"},
            {"key": "legType", "label": "Single Leg / Multi Leg", "type": "select", "options": ["Single Leg", "Two Leg", "Four Leg"]},
            {"key": "oblongCouplerSize", "label": "Oblong and Coupler Size", "type": "text", "placeholder": "e.g. 28 mm Master Link"},
            {"key": "mfgDate", "label": "Date of Mfg", "type": "date"}
        ],
        "checkpoints": [
            {"sNo": 1, "checkpoint": "Corrosion of rope or end attachments"},
            {"sNo": 2, "checkpoint": "Severe localized abrasion or scraping"},
            {"sNo": 3, "checkpoint": "Kinking, crushing, bird caging or rope structure damage"},
            {"sNo": 4, "checkpoint": "Broken wires within allowable limits"},
            {"sNo": 5, "checkpoint": "End attachments free from cracks, wear, or deformity"},
            {"sNo": 6, "checkpoint": "No evidence of heat damage"}
        ]
    },
    "turn_buckle": {
        "id": "turn_buckle",
        "name": "Turn Buckle",
        "documentTitle": "Checklist for Turn Buckle",
        "documentNo": "EW/TPI/CHK/04",
        "revision": "00",
        "effectiveDate": "2026-01-01",
        "fields": [
            {"key": "turnbuckleType", "label": "Types of Turn Buckle", "type": "select", "options": ["Eye & Eye", "Hook & Eye", "Jaw & Jaw", "Hook & Hook", "Jaw & Eye"]},
            {"key": "diameterLength", "label": "Diameter / Length", "type": "text", "placeholder": "e.g. 3/4 inch × 12 inch"},
            {"key": "capacity", "label": "Capacity of Turn Buckle", "type": "text", "placeholder": "e.g. 3.2 Ton WLL"},
            {"key": "mfgDate", "label": "Date of Mfg", "type": "date"}
        ],
        "checkpoints": [
            {"sNo": 1, "checkpoint": "Identification of Equipment"},
            {"sNo": 2, "checkpoint": "Overall Condition (No bending, cracks, pitting, heavy rust)"},
            {"sNo": 3, "checkpoint": "Thread Condition clean and free of stripping"},
            {"sNo": 4, "checkpoint": "Assembly turns smoothly without binding"}
        ]
    },
    "web_sling": {
        "id": "web_sling",
        "name": "Web Sling",
        "documentTitle": "Checklist for Web Sling",
        "documentNo": "EW/TPI/CHK/05",
        "revision": "00",
        "effectiveDate": "2026-01-01",
        "fields": [
            {"key": "slingWidthLengthCapacity", "label": "Sling Width and Length / Capacity", "type": "text", "placeholder": "e.g. 60 mm × 5 Mtr / 2.0 Ton SWL"},
            {"key": "slingTypeMaterial", "label": "Material", "type": "select", "options": ["Polyester Flat Webbing", "Nylon Flat Webbing", "Round Endless Sling"]},
            {"key": "slingColor", "label": "Colour of Sling", "type": "select", "options": ["Violet (1T)", "Green (2T)", "Yellow (3T)", "Grey (4T)", "Red (5T)", "Brown (6T)", "Blue (8T)", "Orange (10T+)"]},
            {"key": "mfgDate", "label": "Date of Mfg", "type": "date"}
        ],
        "checkpoints": [
            {"sNo": 1, "checkpoint": "Identification tag legible"},
            {"sNo": 2, "checkpoint": "No acid or caustic chemical burns"},
            {"sNo": 3, "checkpoint": "No melting, charring, holes, tears, or cuts"},
            {"sNo": 4, "checkpoint": "Stitching intact without broken or worn stitches"}
        ]
    }
}

# ==============================================================================
# GENERAL & HEALTH CHECK ROUTES
# ==============================================================================
@main.route("/")
def home():
    return jsonify({
        "name": "EazyWorld EHS Backend API",
        "version": "2.0.0",
        "status": "online",
        "database": "SQLite Persistent"
    })

@main.route("/api/test")
def test():
    return jsonify({"message": "API is online and responding normally!"})

# ==============================================================================
# AUTHENTICATION ROUTES
# ==============================================================================
@main.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    email = data.get("email", "").strip()
    password = str(data.get("password", "")).strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    username = data.get("username") or email.split("@")[0]
    username = username.strip()

    existing = User.query.filter((User.email.ilike(email)) | (User.username.ilike(username))).first()
    if existing:
        return jsonify({"error": "User with this email or username already exists"}), 409

    name = data.get("name") or f"{data.get('firstName', '')} {data.get('lastName', '')}".strip() or username

    user = User(
        username=username,
        name=name,
        firstName=data.get("firstName", ""),
        lastName=data.get("lastName", ""),
        email=email,
        role=data.get("role", "Admin"),
        status=data.get("status", "active").lower(),
        access=data.get("access", "Full (Admin)"),
        fullAccess=bool(data.get("fullAccess", True))
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User registered successfully", "user": user.to_dict()}), 201

@main.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    login_id = (data.get("email") or data.get("username") or "").strip()
    password = str(data.get("password", "")).strip()

    if not login_id or not password:
        return jsonify({"error": "Please provide both username/email and password"}), 400

    user = User.query.filter(
        (User.email.ilike(login_id)) | (User.username.ilike(login_id))
    ).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    if user.status.lower() != "active":
        return jsonify({"error": "This account is inactive. Please contact your system administrator."}), 403

    return jsonify({
        "message": "Login successful",
        "user": user.to_dict()
    }), 200

# ==============================================================================
# USER MANAGEMENT ROUTES
# ==============================================================================
@main.route("/api/users", methods=["GET"])
def get_users():
    users = User.query.order_by(User.id.desc()).all()
    return jsonify([u.to_dict() for u in users]), 200

@main.route("/api/users", methods=["POST"])
def create_user():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password = str(data.get("password") or "password123").strip()

    if not username or not email:
        return jsonify({"error": "Username and email are required"}), 400

    if User.query.filter((User.username.ilike(username)) | (User.email.ilike(email))).first():
        return jsonify({"error": f"User '{username}' or email '{email}' already exists"}), 409

    name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip() or username

    user = User(
        username=username,
        name=name,
        firstName=data.get("firstName", ""),
        lastName=data.get("lastName", ""),
        email=email,
        role=data.get("role", "Staff"),
        status=data.get("status", "active").lower(),
        access=f"Full ({data.get('role', 'Staff')})" if data.get("fullAccess", True) else "Restricted",
        fullAccess=bool(data.get("fullAccess", True))
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User created successfully", "user": user.to_dict()}), 201

@main.route("/api/users/<string:username>", methods=["PUT"])
def update_user(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    data = request.get_json() or {}
    if "email" in data:
        user.email = data["email"].strip()
    if "firstName" in data:
        user.firstName = data["firstName"].strip()
    if "lastName" in data:
        user.lastName = data["lastName"].strip()
    if "role" in data:
        user.role = data["role"].strip()
        user.access = f"Full ({user.role})" if user.fullAccess else "Restricted"
    if "status" in data:
        user.status = data["status"].strip().lower()
    if "fullAccess" in data:
        user.fullAccess = bool(data["fullAccess"])
        user.access = f"Full ({user.role})" if user.fullAccess else "Restricted"
    if "password" in data and data["password"]:
        user.set_password(str(data["password"]).strip())

    user.name = f"{user.firstName} {user.lastName}".strip() or user.username
    db.session.commit()

    return jsonify({"message": "User updated successfully", "user": user.to_dict()}), 200

@main.route("/api/users/<string:username>", methods=["DELETE"])
def delete_user(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": f"User '{username}' deleted successfully"}), 200

@main.route("/api/users/<string:username>/reset-password", methods=["POST"])
def reset_password(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    data = request.get_json() or {}
    new_password = str(data.get("password") or "password123").strip()
    user.set_password(new_password)
    db.session.commit()

    return jsonify({"message": f"Password for '{username}' was reset successfully"}), 200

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

# ==============================================================================
# TPI INSPECTIONS & MASTER TEMPLATES
# ==============================================================================
@main.route("/api/tpi/templates", methods=["GET"])
def get_tpi_templates():
    master_path = os.path.join(os.path.dirname(__file__), "tpi_templates_master.json")
    if os.path.exists(master_path):
        try:
            with open(master_path, "r", encoding="utf-8") as f:
                TPI_TEMPLATES.update(json.load(f))
        except Exception as e:
            print(f"Notice: Failed to reload master templates: {e}")
    return jsonify(TPI_TEMPLATES), 200

@main.route("/api/tpi/inspections", methods=["GET"])
def get_tpi_inspections():
    inspections = TpiInspection.query.order_by(TpiInspection.id.desc()).all()
    return jsonify([insp.to_dict() for insp in inspections]), 200

@main.route("/api/tpi/inspections", methods=["POST"])
def create_tpi_inspection():
    data = request.get_json() or {}
    new_id = (db.session.query(db.func.max(TpiInspection.id)).scalar() or 0) + 1
    new_code = data.get("inspectionCode") or f"EW-INSP-2026-{new_id:03d}"

    inspection = TpiInspection(
        inspectionCode=new_code,
        templateId=data.get("templateId", "fall_arrester"),
        documentTitle=data.get("documentTitle", "Checklist for Fall Arrester"),
        documentNo=data.get("documentNo", "EW/TPI/CHK/01"),
        revision=data.get("revision", "00"),
        effectiveDate=data.get("effectiveDate", "2026-01-01"),
        siteLocation=data.get("siteLocation", ""),
        inspectionDate=data.get("inspectionDate", ""),
        customerName=data.get("customerName", ""),
        customerAddress=data.get("customerAddress", ""),
        makeAndModel=data.get("makeAndModel", ""),
        assetCode=data.get("assetCode", ""),
        particulars_json=json.dumps(data.get("particulars", {})),
        checkpoints_json=json.dumps(data.get("checkpoints", [])),
        overallStatus=data.get("overallStatus", "ACCEPTABLE"),
        nextInspectionDue=data.get("nextInspectionDue", ""),
        additionalRemarks=data.get("additionalRemarks", ""),
        siteAuthorizedPerson_json=json.dumps(data.get("siteAuthorizedPerson", {})),
        inspector_json=json.dumps(data.get("inspector", {}))
    )
    db.session.add(inspection)
    db.session.commit()

    return jsonify({"message": "Inspection saved successfully", "inspection": inspection.to_dict()}), 201

@main.route("/api/tpi/inspections/<int:inspection_id>", methods=["GET"])
def get_tpi_inspection(inspection_id):
    inspection = TpiInspection.query.get(inspection_id)
    if not inspection:
        return jsonify({"error": "Inspection record not found"}), 404
    return jsonify(inspection.to_dict()), 200

@main.route("/api/tpi/inspections/<int:inspection_id>", methods=["PUT"])
def update_tpi_inspection(inspection_id):
    inspection = TpiInspection.query.get(inspection_id)
    if not inspection:
        return jsonify({"error": "Inspection record not found"}), 404

    data = request.get_json() or {}
    for field in [
        "documentTitle", "documentNo", "revision", "effectiveDate", "siteLocation",
        "inspectionDate", "customerName", "customerAddress", "makeAndModel",
        "assetCode", "overallStatus", "nextInspectionDue", "additionalRemarks"
    ]:
        if field in data:
            setattr(inspection, field, data[field])

    if "particulars" in data:
        inspection.particulars_json = json.dumps(data["particulars"])
    if "checkpoints" in data:
        inspection.checkpoints_json = json.dumps(data["checkpoints"])
    if "siteAuthorizedPerson" in data:
        inspection.siteAuthorizedPerson_json = json.dumps(data["siteAuthorizedPerson"])
    if "inspector" in data:
        inspection.inspector_json = json.dumps(data["inspector"])

    db.session.commit()
    return jsonify({"message": "Inspection updated successfully", "inspection": inspection.to_dict()}), 200

@main.route("/api/tpi/inspections/<int:inspection_id>", methods=["DELETE"])
def delete_tpi_inspection(inspection_id):
    inspection = TpiInspection.query.get(inspection_id)
    if not inspection:
        return jsonify({"error": "Inspection record not found"}), 404

    db.session.delete(inspection)
    db.session.commit()
    return jsonify({"message": "Inspection deleted successfully"}), 200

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