from app.extensions import db

class Candidate(db.Model):
    __tablename__ = "candidates"

    id = db.Column(db.Integer, primary_key=True)
    regNo = db.Column(db.String(100), unique=True, nullable=False)
    batchNo = db.Column(db.String(100), default="")
    name = db.Column(db.String(255), nullable=False)
    company = db.Column(db.String(255), default="")
    designation = db.Column(db.String(100), default="")
    bloodGroup = db.Column(db.String(20), default="")
    aadharNo = db.Column(db.String(50), default="")
    mobile = db.Column(db.String(50), default="")
    email = db.Column(db.String(120), default="")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "regNo": self.regNo,
            "batchNo": self.batchNo,
            "name": self.name,
            "company": self.company,
            "designation": self.designation,
            "bloodGroup": self.bloodGroup,
            "aadharNo": self.aadharNo,
            "mobile": self.mobile,
            "email": self.email,
            "status": self.status,
            "date": self.date
        }

