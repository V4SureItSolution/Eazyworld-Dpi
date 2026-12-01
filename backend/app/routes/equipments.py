import io
import json
import os
import re
from datetime import datetime
from flask import jsonify, request
from pypdf import PdfReader
from app.extensions import db
from app.models import Equipment
from . import main


def _normalize_checkpoint_list(raw_list):
    """Normalize checkpoint items into [{"sNo": int, "checkpoint": str}, ...]."""
    if not isinstance(raw_list, list):
        return []
    normalized = []
    for item in raw_list:
        if isinstance(item, dict):
            text = str(item.get("checkpoint") or item.get("text") or "").strip()
        else:
            text = str(item or "").strip()
        if text:
            normalized.append({"sNo": len(normalized) + 1, "checkpoint": text})
    return normalized


def _normalize_fields(raw_fields):
    """Normalize equipment particular fields into standard template field objects."""
    if not isinstance(raw_fields, list):
        return []
    result = []
    seen_keys = set()
    for item in raw_fields:
        if isinstance(item, dict):
            label = str(item.get("label") or item.get("key") or "").strip()
        else:
            label = str(item or "").strip()
        if not label:
            continue
        key = re.sub(r"[^a-z0-9]", "", label.lower()) or f"field{len(result) + 1}"
        if key in seen_keys:
            continue
        seen_keys.add(key)
        result.append({
            "key": key,
            "label": label,
            "type": item.get("type", "text") if isinstance(item, dict) else "text",
            "placeholder": item.get("placeholder", f"Enter {label}") if isinstance(item, dict) else f"Enter {label}"
        })
    return result


def _infer_category(text):
    lower = text.lower()
    if any(w in lower for w in ("harness", "arrester", "helmet", "safety", "lifeline", "lanyard")):
        return "Safety & Lifting"
    if any(w in lower for w in ("forklift", "pallet", "stacker", "trolley", "material")):
        return "Material Handling"
    if any(w in lower for w in ("excavator", "bulldozer", "loader", "grader", "roller", "dumper", "rig")):
        return "Heavy Machinery"
    return "Lifting Equipment"


def _normalize_pdf_date(raw_date):
    if not raw_date:
        return datetime.utcnow().strftime("%Y-%m-%d")
    raw = raw_date.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d", "%d.%m.%Y"):
        try:
            return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return datetime.utcnow().strftime("%Y-%m-%d")


def _parse_equipment_pdf_text(text, filename=""):
    """Extract equipment metadata, particular fields, and numbered checkpoints from PDF text."""
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    full_text = "\n".join(lines)

    # Document / equipment code
    code = ""
    code_match = re.search(r"\b(EW/TPI/[A-Z0-9]+/\d+|[A-Z]{2,6}/[A-Z0-9/]{2,}\d+)\b", full_text, re.IGNORECASE)
    if code_match:
        code = code_match.group(1).upper()
    else:
        labeled_code = re.search(
            r"(?:Document\s*No\.?|Doc\.?\s*No\.?|Equipment\s*Code)\s*[:\-]\s*([A-Z0-9/_-]+)",
            full_text,
            re.IGNORECASE
        )
        if labeled_code:
            code = labeled_code.group(1).upper()

    # Equipment name & document title
    document_title = ""
    name = ""
    title_match = re.search(r"(Checklist\s+(?:for|of)\s+[^\n\r]{2,120})", full_text, re.IGNORECASE)
    if title_match:
        document_title = re.sub(r"\s+(?:Document|Doc|Rev|Revision|Effective).*$", "", title_match.group(1), flags=re.IGNORECASE).strip()
        name = re.sub(r"^Checklist\s+(?:for|of)\s+", "", document_title, flags=re.IGNORECASE).strip().upper()
    else:
        name_match = re.search(r"(?:Equipment\s*Name|Item\s*Name|Title)\s*[:\-]\s*([^\n\r]{2,100})", full_text, re.IGNORECASE)
        if name_match:
            name = name_match.group(1).strip().upper()
            document_title = f"Checklist for {name.title()}"

    if not name and filename:
        base = os.path.splitext(os.path.basename(filename))[0]
        base = re.sub(r"[_-]+", " ", base).strip()
        name = base.upper() if base else "NEW EQUIPMENT"
        document_title = document_title or f"Checklist for {name.title()}"

    if not code and name:
        initials = "".join(w[0] for w in re.findall(r"[A-Za-z0-9]+", name)[:3]).upper() or "EQ"
        code = f"EQ-{initials}-01"

    # Effective date
    date_match = re.search(
        r"(?:Effective\s*Date|Date)\s*[:\-]?\s*(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/.]\d{2}[-/.]\d{4})",
        full_text,
        re.IGNORECASE
    )
    iso_date = _normalize_pdf_date(date_match.group(1) if date_match else "")

    # Extract numbered checkpoints (e.g. "1. Check ...", "1) Check ...", "01 Check ...")
    stop_prefixes = (
        "overall status", "additional remarks", "inspector", "site authorized",
        "authorized person", "signature", "page ", "note:", "acceptable", "not acceptable"
    )
    header_noise = re.compile(
        r"^(?:s\.?\s*no\.?|sl\.?\s*no\.?|sr\.?\s*no\.?|inspection\s*checkpoints?|checkpoints?|remarks|status|ok\s*/?\s*not\s*ok)$",
        re.IGNORECASE
    )
    checkpoints = []
    current_cp = None
    expected_num = 1

    for ln in lines:
        lower_ln = ln.lower()
        if current_cp and any(lower_ln.startswith(sp) for sp in stop_prefixes):
            checkpoints.append(current_cp)
            current_cp = None
            break

        m = re.match(r"^0*(\d{1,2})\s*(?:[.)\-:]|\s)\s*(.+)$", ln)
        if m:
            num = int(m.group(1))
            body = m.group(2).strip()
            # Clean trailing status/remarks columns if extracted from a table row
            body = re.sub(r"\s+(?:OK|NOT\s*OK|N/?A|ACCEPTABLE)(?:\s+(?:OK|NOT\s*OK|N/?A))*\s*$", "", body, flags=re.IGNORECASE).strip()
            if body and not header_noise.match(body) and (num == expected_num or (1 <= num <= 60 and num > (expected_num - 1) and len(body) >= 4)):
                if current_cp:
                    checkpoints.append(current_cp)
                current_cp = body
                expected_num = num + 1
                continue

        # Bullet items if no numbered checkpoints yet
        bullet = re.match(r"^[•\-\*]\s+(.+)$", ln)
        if bullet and not checkpoints and len(bullet.group(1).strip()) >= 4:
            if current_cp:
                checkpoints.append(current_cp)
            current_cp = bullet.group(1).strip()
            continue

        # Multi-line continuation of an active checkpoint
        if current_cp and len(ln) > 2 and not header_noise.match(ln) and not re.match(r"^(?:Document|Revision|Effective|Page)\b", ln, re.IGNORECASE):
            if ":" not in ln[:28]:
                current_cp = f"{current_cp} {ln}".strip()

    if current_cp:
        checkpoints.append(current_cp)

    checkpoint_list = [{"sNo": idx + 1, "checkpoint": cp} for idx, cp in enumerate(checkpoints)]

    # Extract particular fields (lines like "Make & Model:" or "Capacity :" before checkpoints)
    skip_field_labels = {
        "document no", "doc no", "revision", "rev", "effective date", "date",
        "site location", "inspection date", "customer name", "customer address",
        "overall status", "additional remarks", "signature", "name", "designation"
    }
    raw_fields = []
    for ln in lines:
        if re.match(r"^0*1\s*(?:[.)\-:]|\s)\s*\S", ln):
            break
        fm = re.match(r"^([A-Za-z0-9 &/().\-]{3,42})\s*:\s*(?:_{2,}|.*)?$", ln)
        if fm:
            lbl = fm.group(1).strip()
            if lbl.lower() not in skip_field_labels and not lbl.lower().startswith("checklist"):
                raw_fields.append(lbl)

    fields = _normalize_fields(raw_fields)

    return {
        "name": name or "NEW EQUIPMENT",
        "code": code or "EQ-NEW-01",
        "category": _infer_category(f"{name} {full_text[:800]}"),
        "documentTitle": document_title or f"Checklist for {(name or 'New Equipment').title()}",
        "date": iso_date,
        "checkpoints": len(checkpoint_list),
        "checkpointList": checkpoint_list,
        "fields": fields,
        "status": "Active"
    }

# ==============================================================================
# EQUIPMENTS
# ==============================================================================
@main.route("/api/equipments", methods=["GET"])
def get_equipments():
    records = Equipment.query.order_by(Equipment.id.asc()).all()
    return jsonify([r.to_dict() for r in records]), 200

@main.route("/api/equipments/parse-pdf", methods=["POST"])
def parse_equipment_pdf():
    uploaded = request.files.get("file")
    if not uploaded or not uploaded.filename:
        return jsonify({"error": "Please select a PDF file to upload"}), 400
    if not uploaded.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF (.pdf) files are supported"}), 400

    try:
        pdf_bytes = uploaded.read()
        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted_pages = [(page.extract_text() or "") for page in reader.pages]
        combined_text = "\n".join(extracted_pages).strip()
    except Exception as err:
        return jsonify({"error": f"Failed to read PDF: {err}"}), 400

    if not combined_text:
        return jsonify({
            "error": "No selectable text found in this PDF (it may be a scanned image). Please upload a text-based PDF or enter checkpoints manually."
        }), 400

    parsed = _parse_equipment_pdf_text(combined_text, uploaded.filename)
    return jsonify(parsed), 200

@main.route("/api/equipments", methods=["POST"])
def add_equipment():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip().upper()
    code = (data.get("code") or "").strip().upper()
    if not name or not code:
        return jsonify({"error": "Equipment name and code are required"}), 400

    checkpoint_list = _normalize_checkpoint_list(data.get("checkpointList"))
    fields = _normalize_fields(data.get("fields"))
    requested_count = int(data.get("checkpoints") or 0)
    checkpoint_count = len(checkpoint_list) if checkpoint_list else requested_count

    next_mas_id = (db.session.query(db.func.max(Equipment.masId)).scalar() or 0) + 1
    record = Equipment(
        masId=next_mas_id,
        name=name,
        code=code,
        category=data.get("category", "Lifting Equipment"),
        checkpoints=checkpoint_count,
        checkpoints_json=json.dumps(checkpoint_list),
        fields_json=json.dumps(fields),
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
    if "checkpointList" in data:
        checkpoint_list = _normalize_checkpoint_list(data.get("checkpointList"))
        record.checkpoints_json = json.dumps(checkpoint_list)
        if checkpoint_list:
            record.checkpoints = len(checkpoint_list)
        elif "checkpoints" in data:
            record.checkpoints = int(data["checkpoints"] or 0)
    elif "checkpoints" in data:
        record.checkpoints = int(data["checkpoints"] or 0)
    if "fields" in data:
        record.fields_json = json.dumps(_normalize_fields(data.get("fields")))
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

