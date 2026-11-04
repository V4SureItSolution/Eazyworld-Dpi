from app.extensions import db

class TrainingTitle(db.Model):
    __tablename__ = "training_titles"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "title": self.title,
            "status": self.status,
            "date": self.date
        }

class BatchNo(db.Model):
    __tablename__ = "batch_nos"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    batchNo = db.Column(db.String(100), nullable=False)
    city = db.Column(db.String(100), default="")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "batchNo": self.batchNo,
            "city": self.city,
            "status": self.status,
            "date": self.date
        }

class OrganizationDetail(db.Model):
    __tablename__ = "organization_details"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(100), default="")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "name": self.name,
            "code": self.code,
            "status": self.status,
            "date": self.date
        }

class CompanyInfo(db.Model):
    __tablename__ = "company_info"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(100), default="")
    status = db.Column(db.String(50), default="Active")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "code": self.code,
            "status": self.status
        }

class Trainer(db.Model):
    __tablename__ = "trainers"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(100), default="")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "name": self.name,
            "code": self.code,
            "status": self.status,
            "date": self.date
        }

class WorkLocation(db.Model):
    __tablename__ = "work_locations"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    locationName = db.Column(db.String(255), nullable=False)
    contractNo = db.Column(db.String(100), default="-")
    incharge = db.Column(db.String(255), default="")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "locationName": self.locationName,
            "name": self.locationName,
            "contractNo": self.contractNo,
            "code": self.contractNo,
            "incharge": self.incharge,
            "status": self.status,
            "date": self.date
        }

class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    projectName = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "projectName": self.projectName,
            "name": self.projectName,
            "status": self.status,
            "date": self.date
        }

class DrivingLicense(db.Model):
    __tablename__ = "driving_licenses"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    type = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "type": self.type,
            "name": self.type,
            "status": self.status,
            "date": self.date
        }

