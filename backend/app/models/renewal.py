from app.extensions import db

class RenewalRecord(db.Model):
    __tablename__ = "renewal_records"

    id = db.Column(db.Integer, primary_key=True)
    assetOrPersonName = db.Column(db.String(255), nullable=False)
    type = db.Column(db.String(100), default="Equipment")
    certificateNo = db.Column(db.String(100), default="")
    issueDate = db.Column(db.String(50), default="")
    expiryDate = db.Column(db.String(50), default="")
    status = db.Column(db.String(50), default="Due Soon")
    remarks = db.Column(db.Text, default="")

    def to_dict(self):
        return {
            "id": self.id,
            "assetOrPersonName": self.assetOrPersonName,
            "type": self.type,
            "certificateNo": self.certificateNo,
            "issueDate": self.issueDate,
            "expiryDate": self.expiryDate,
            "status": self.status,
            "remarks": self.remarks
        }

