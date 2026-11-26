import json
from datetime import datetime
from app.extensions import db


class TpiInspectionRecord(db.Model):
    """Flat TPI Inspection record matching the Excel sheet columns."""
    __tablename__ = "tpi_inspection_records"

    id = db.Column(db.Integer, primary_key=True)
    sl_no = db.Column(db.Integer, nullable=True)
    inspection_date = db.Column(db.String(50), default="")
    due_date = db.Column(db.String(50), default="")
    batch_no = db.Column(db.String(100), default="")
    package = db.Column(db.String(255), default="")
    site = db.Column(db.String(255), default="")
    description = db.Column(db.Text, default="")
    equipment_serial_number = db.Column(db.String(255), default="")
    quantity = db.Column(db.String(50), default="")
    certification_link = db.Column(db.Text, default="")
    certificate_number = db.Column(db.String(255), default="")
    remarks = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "sl_no": self.sl_no,
            "inspection_date": self.inspection_date,
            "due_date": self.due_date,
            "batch_no": self.batch_no,
            "package": self.package,
            "site": self.site,
            "description": self.description,
            "equipment_serial_number": self.equipment_serial_number,
            "quantity": self.quantity,
            "certification_link": self.certification_link,
            "certificate_number": self.certificate_number,
            "remarks": self.remarks,
            "created_at": self.created_at.isoformat() if self.created_at else ""
        }


class TpiInspection(db.Model):
    __tablename__ = "tpi_inspections"

    id = db.Column(db.Integer, primary_key=True)
    inspectionCode = db.Column(db.String(100), unique=True, nullable=False)
    templateId = db.Column(db.String(100), default="fall_arrester")
    documentTitle = db.Column(db.String(255), default="")
    documentNo = db.Column(db.String(100), default="")
    revision = db.Column(db.String(50), default="00")
    effectiveDate = db.Column(db.String(50), default="")
    siteLocation = db.Column(db.String(255), default="")
    inspectionDate = db.Column(db.String(50), default="")
    customerName = db.Column(db.String(255), default="")
    customerAddress = db.Column(db.Text, default="")
    makeAndModel = db.Column(db.String(255), default="")
    assetCode = db.Column(db.String(100), default="")
    particulars_json = db.Column(db.Text, default="{}")
    checkpoints_json = db.Column(db.Text, default="[]")
    overallStatus = db.Column(db.String(50), default="ACCEPTABLE")
    nextInspectionDue = db.Column(db.String(50), default="")
    additionalRemarks = db.Column(db.Text, default="")
    siteAuthorizedPerson_json = db.Column(db.Text, default="{}")
    inspector_json = db.Column(db.Text, default="{}")
    createdAt = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "inspectionCode": self.inspectionCode,
            "templateId": self.templateId,
            "documentTitle": self.documentTitle,
            "documentNo": self.documentNo,
            "revision": self.revision,
            "effectiveDate": self.effectiveDate,
            "siteLocation": self.siteLocation,
            "inspectionDate": self.inspectionDate,
            "customerName": self.customerName,
            "customerAddress": self.customerAddress,
            "makeAndModel": self.makeAndModel,
            "assetCode": self.assetCode,
            "particulars": json.loads(self.particulars_json or "{}"),
            "checkpoints": json.loads(self.checkpoints_json or "[]"),
            "overallStatus": self.overallStatus,
            "nextInspectionDue": self.nextInspectionDue,
            "additionalRemarks": self.additionalRemarks,
            "siteAuthorizedPerson": json.loads(self.siteAuthorizedPerson_json or "{}"),
            "inspector": json.loads(self.inspector_json or "{}"),
            "createdAt": self.createdAt.isoformat() if self.createdAt else ""
        }

