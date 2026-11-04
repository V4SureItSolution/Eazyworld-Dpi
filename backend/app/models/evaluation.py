import json
from app.extensions import db

class EvaluationRecord(db.Model):
    __tablename__ = "evaluation_records"

    id = db.Column(db.Integer, primary_key=True)
    formTitle = db.Column(db.String(255), nullable=False)
    operator = db.Column(db.String(255), nullable=False)
    evaluationDate = db.Column(db.String(50), default="")
    equipment = db.Column(db.String(100), default="")
    score = db.Column(db.String(50), default="Pass")
    result = db.Column(db.String(50), default="Competent")
    details_json = db.Column(db.Text, default="{}")

    def to_dict(self):
        return {
            "id": self.id,
            "formTitle": self.formTitle,
            "operator": self.operator,
            "evaluationDate": self.evaluationDate,
            "equipment": self.equipment,
            "score": self.score,
            "result": self.result,
            "details": json.loads(self.details_json or "{}")
        }

