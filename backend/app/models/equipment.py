import json
from app.extensions import db

class Equipment(db.Model):
    __tablename__ = "equipments"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(100), default="Lifting Equipment")
    checkpoints = db.Column(db.Integer, default=0)
    checkpoints_json = db.Column(db.Text, default="[]")
    fields_json = db.Column(db.Text, default="[]")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "name": self.name,
            "code": self.code,
            "category": self.category,
            "checkpoints": self.checkpoints,
            "checkpointList": json.loads(self.checkpoints_json or "[]"),
            "fields": json.loads(self.fields_json or "[]"),
            "status": self.status,
            "date": self.date
        }

