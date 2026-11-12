from app.extensions import db

class Equipment(db.Model):
    __tablename__ = "equipments"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(100), default="Lifting Equipment")
    checkpoints = db.Column(db.Integer, default=0)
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
            "status": self.status,
            "date": self.date
        }

