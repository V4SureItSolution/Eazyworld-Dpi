import json
from datetime import datetime
from app.extensions import db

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

