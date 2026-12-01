from datetime import datetime
from flask import jsonify, request
from app.models import (
    User,
    BatchNo,
    Candidate,
    Equipment,
    TpiInspection,
    TpiInspectionRecord,
    RenewalRecord
)
from . import main
from .inspections import TPI_TEMPLATES


def _parse_report_date(value):
    """Parse YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, or YYYY/MM/DD date strings."""
    if not value:
        return None
    raw = str(value).strip()
    if not raw:
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(raw[:10], fmt).date()
        except ValueError:
            continue
    return None


def _in_date_range(date_str, from_dt, to_dt):
    if not from_dt and not to_dt:
        return True
    parsed = _parse_report_date(date_str)
    if not parsed:
        return False
    if from_dt and parsed < from_dt:
        return False
    if to_dt and parsed > to_dt:
        return False
    return True


def _normalize_text(value):
    return "".join(ch for ch in (value or "").upper() if ch.isalnum())


def _matches_org(candidate_or_customer, org_filter):
    if not org_filter or org_filter in ("ALL", "Select", "-- Select Organization --"):
        return True
    norm_filter = _normalize_text(org_filter)
    norm_val = _normalize_text(candidate_or_customer)
    if not norm_filter:
        return True
    return norm_filter in norm_val or norm_val in norm_filter if norm_val else False


def _is_all_filter(val, placeholders=()):
    cleaned = (val or "").strip()
    return not cleaned or cleaned.upper() == "ALL" or cleaned in placeholders


# ==============================================================================
# REPORTS & DASHBOARD SUMMARY
# ==============================================================================
@main.route("/api/reports/summary", methods=["GET"])
def get_dashboard_summary():
    user_count = User.query.count()
    batch_count = BatchNo.query.count()
    equipments_count = max(len(TPI_TEMPLATES), Equipment.query.count())
    inspections_count = TpiInspection.query.count()
    renewals_due = RenewalRecord.query.filter(RenewalRecord.status.in_(["Due Soon", "Expired"])).count()

    return jsonify({
        "totalUsers": user_count,
        "totalBatches": batch_count,
        "totalEquipments": equipments_count,
        "totalInspections": inspections_count,
        "renewalsDue": renewals_due
    }), 200


@main.route("/api/reports/batch", methods=["GET"])
def get_batch_report():
    batch_no = (request.args.get("batchNo") or "").strip()
    query = Candidate.query
    batch_record = None

    if not _is_all_filter(batch_no, ("-- Select Batch No --", "Select a batch number")):
        query = query.filter_by(batchNo=batch_no)
        batch_obj = BatchNo.query.filter_by(batchNo=batch_no).first()
        batch_record = batch_obj.to_dict() if batch_obj else None

    candidates = [c.to_dict() for c in query.order_by(Candidate.id.desc()).all()]
    active_count = sum(1 for c in candidates if (c.get("status") or "").lower() == "active")
    companies = {c["company"] for c in candidates if c.get("company")}

    return jsonify({
        "batch": batch_record,
        "candidates": candidates,
        "summary": {
            "totalCandidates": len(candidates),
            "activeCandidates": active_count,
            "inactiveCandidates": len(candidates) - active_count,
            "uniqueCompanies": len(companies)
        }
    }), 200


@main.route("/api/reports/overall", methods=["GET"])
def get_overall_report():
    batch_no = (request.args.get("batchNo") or "").strip()
    org = (request.args.get("organization") or "").strip()

    filter_by_batch = not _is_all_filter(batch_no, ("-- Select Batch No --", "Select a batch number"))
    filter_by_org = not _is_all_filter(org, ("-- Select Organization --", "Select"))

    candidates_raw = Candidate.query.order_by(Candidate.id.desc()).all()
    candidates = []
    for c in candidates_raw:
        if filter_by_batch and (c.batchNo or "").strip() != batch_no:
            continue
        if filter_by_org and not _matches_org(c.company, org):
            continue
        candidates.append(c.to_dict())

    inspections_raw = TpiInspection.query.order_by(TpiInspection.id.desc()).all()
    inspections = []
    for insp in inspections_raw:
        insp_dict = insp.to_dict()
        if filter_by_org and not _matches_org(insp_dict.get("customerName", ""), org):
            continue
        if filter_by_batch:
            insp_batch = str((insp_dict.get("particulars") or {}).get("batchNo") or "").strip()
            if insp_batch != batch_no:
                continue
        inspections.append(insp_dict)

    acceptable = sum(1 for i in inspections if i.get("overallStatus") == "ACCEPTABLE")
    conditional = sum(1 for i in inspections if i.get("overallStatus") == "CONDITIONAL")
    not_acceptable = sum(1 for i in inspections if i.get("overallStatus") == "NOT ACCEPTABLE")

    tpi_records = []
    for rec in TpiInspectionRecord.query.order_by(TpiInspectionRecord.id.desc()).all():
        if filter_by_batch and (rec.batch_no or "").strip() != batch_no:
            continue
        if filter_by_org and not (_matches_org(rec.package, org) or _matches_org(rec.site, org)):
            continue
        tpi_records.append(rec.to_dict())

    return jsonify({
        "candidates": candidates,
        "inspections": inspections,
        "tpiRecords": tpi_records,
        "summary": {
            "totalCandidates": len(candidates),
            "activeCandidates": sum(1 for c in candidates if (c.get("status") or "").lower() == "active"),
            "totalInspections": len(inspections),
            "totalTpiRecords": len(tpi_records),
            "acceptableInspections": acceptable,
            "conditionalInspections": conditional,
            "notAcceptableInspections": not_acceptable
        }
    }), 200


@main.route("/api/reports/monthly", methods=["GET"])
def get_monthly_report():
    org = (request.args.get("organization") or "").strip()
    from_dt = _parse_report_date(request.args.get("fromDate"))
    to_dt = _parse_report_date(request.args.get("toDate"))

    filter_by_org = not _is_all_filter(org, ("-- Select Organization --", "Select"))

    candidates = []
    for c in Candidate.query.order_by(Candidate.id.desc()).all():
        if filter_by_org and not _matches_org(c.company, org):
            continue
        if not _in_date_range(c.date, from_dt, to_dt):
            continue
        candidates.append(c.to_dict())

    inspections = []
    for insp in TpiInspection.query.order_by(TpiInspection.id.desc()).all():
        if filter_by_org and not _matches_org(insp.customerName, org):
            continue
        if not _in_date_range(insp.inspectionDate, from_dt, to_dt):
            continue
        inspections.append(insp.to_dict())

    return jsonify({
        "candidates": candidates,
        "inspections": inspections,
        "summary": {
            "totalCandidates": len(candidates),
            "totalInspections": len(inspections),
            "acceptableCount": sum(1 for i in inspections if i.get("overallStatus") == "ACCEPTABLE"),
            "conditionalCount": sum(1 for i in inspections if i.get("overallStatus") == "CONDITIONAL"),
            "notAcceptableCount": sum(1 for i in inspections if i.get("overallStatus") == "NOT ACCEPTABLE")
        }
    }), 200


@main.route("/api/reports/consolidated", methods=["GET"])
def get_consolidated_report():
    from_dt = _parse_report_date(request.args.get("fromDate"))
    to_dt = _parse_report_date(request.args.get("toDate"))

    candidates = [
        c.to_dict() for c in Candidate.query.order_by(Candidate.id.desc()).all()
        if _in_date_range(c.date, from_dt, to_dt)
    ]
    inspections = [
        i.to_dict() for i in TpiInspection.query.order_by(TpiInspection.id.desc()).all()
        if _in_date_range(i.inspectionDate, from_dt, to_dt)
    ]
    renewals = [
        r.to_dict() for r in RenewalRecord.query.order_by(RenewalRecord.id.desc()).all()
        if _in_date_range(r.expiryDate or r.issueDate, from_dt, to_dt)
    ]
    tpi_records = [
        r.to_dict() for r in TpiInspectionRecord.query.order_by(TpiInspectionRecord.id.desc()).all()
        if _in_date_range(r.inspection_date, from_dt, to_dt)
    ]

    return jsonify({
        "candidates": candidates,
        "inspections": inspections,
        "tpiRecords": tpi_records,
        "renewals": renewals,
        "summary": {
            "totalCandidates": len(candidates),
            "totalInspections": len(inspections),
            "totalTpiRecords": len(tpi_records),
            "acceptableInspections": sum(1 for i in inspections if i.get("overallStatus") == "ACCEPTABLE"),
            "notAcceptableInspections": sum(1 for i in inspections if i.get("overallStatus") == "NOT ACCEPTABLE"),
            "totalRenewals": len(renewals),
            "renewalsDue": sum(1 for r in renewals if r.get("status") == "Due Soon"),
            "renewalsExpired": sum(1 for r in renewals if r.get("status") == "Expired")
        }
    }), 200
