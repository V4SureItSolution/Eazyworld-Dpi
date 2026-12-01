import json
import os
import re
from flask import jsonify, request
from app.extensions import db
from app.models import Equipment, TpiInspection, TpiInspectionRecord
from . import main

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

# Dynamically load all 51 master checklist templates from extracted JSON
MASTER_TEMPLATES_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "tpi_templates_master.json")
if os.path.exists(MASTER_TEMPLATES_PATH):
    try:
        with open(MASTER_TEMPLATES_PATH, "r", encoding="utf-8") as f:
            TPI_TEMPLATES.update(json.load(f))
    except Exception as e:
        print(f"Notice: Failed to load master templates: {e}")

# ==============================================================================
# TPI INSPECTIONS & MASTER TEMPLATES
# ==============================================================================
@main.route("/api/tpi/templates", methods=["GET"])
def get_tpi_templates():
    # Reload master templates from JSON on each request to ensure new templates are immediately available
    if os.path.exists(MASTER_TEMPLATES_PATH):
        try:
            with open(MASTER_TEMPLATES_PATH, "r", encoding="utf-8") as f:
                TPI_TEMPLATES.update(json.load(f))
        except Exception as e:
            print(f"Notice: Failed to reload master templates: {e}")

    combined = dict(TPI_TEMPLATES)
    # Also include active custom equipments that define custom checkpoints
    for eq in Equipment.query.filter_by(status="Active").order_by(Equipment.id.asc()).all():
        eq_dict = eq.to_dict()
        cp_list = eq_dict.get("checkpointList") or []
        if not cp_list:
            continue
        slug = re.sub(r"[^a-z0-9]+", "_", eq.name.lower()).strip("_") or f"custom_{eq.id}"
        if slug in combined:
            slug = f"{slug}_{eq.id}"
        combined[slug] = {
            "id": slug,
            "name": eq.name.title(),
            "documentTitle": f"Checklist for {eq.name.title()}",
            "documentNo": eq.code,
            "revision": "00",
            "effectiveDate": eq.date or "2026-01-01",
            "fields": eq_dict.get("fields") or [],
            "checkpoints": cp_list
        }
    return jsonify(combined), 200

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
# TPI INSPECTION RECORDS (Excel-based flat records)
# ==============================================================================

RECORD_FIELDS = [
    "sl_no", "inspection_date", "due_date", "batch_no", "package",
    "site", "description", "equipment_serial_number", "quantity",
    "certification_link", "certificate_number", "remarks"
]

@main.route("/api/tpi/records", methods=["GET"])
def get_tpi_records():
    records = TpiInspectionRecord.query.order_by(TpiInspectionRecord.id.desc()).all()
    return jsonify([r.to_dict() for r in records]), 200


@main.route("/api/tpi/records", methods=["POST"])
def create_tpi_record():
    data = request.get_json() or {}
    record = TpiInspectionRecord(**{f: data.get(f, "") for f in RECORD_FIELDS if f != "sl_no"})
    record.sl_no = data.get("sl_no")
    db.session.add(record)
    db.session.commit()
    return jsonify({"message": "Record saved", "record": record.to_dict()}), 201


@main.route("/api/tpi/records/bulk", methods=["POST"])
def bulk_create_tpi_records():
    rows = request.get_json() or []
    if not isinstance(rows, list):
        return jsonify({"error": "Expected a list of records"}), 400
    created = []
    for data in rows:
        record = TpiInspectionRecord(**{f: str(data.get(f, "") or "") for f in RECORD_FIELDS if f != "sl_no"})
        record.sl_no = data.get("sl_no")
        db.session.add(record)
        created.append(record)
    db.session.commit()
    return jsonify({"message": f"{len(created)} records imported", "records": [r.to_dict() for r in created]}), 201


@main.route("/api/tpi/records/<int:record_id>", methods=["PUT"])
def update_tpi_record(record_id):
    record = TpiInspectionRecord.query.get(record_id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    data = request.get_json() or {}
    for f in RECORD_FIELDS:
        if f in data:
            setattr(record, f, data[f])
    db.session.commit()
    return jsonify({"message": "Record updated", "record": record.to_dict()}), 200


@main.route("/api/tpi/records/<int:record_id>", methods=["DELETE"])
def delete_tpi_record(record_id):
    record = TpiInspectionRecord.query.get(record_id)
    if not record:
        return jsonify({"error": "Record not found"}), 404
    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Record deleted"}), 200
