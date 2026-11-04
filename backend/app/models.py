import json
from datetime import datetime
from app.extensions import db, bcrypt

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    firstName = db.Column(db.String(80), default="")
    lastName = db.Column(db.String(80), default="")
    email = db.Column(db.String(120), nullable=False, index=True)
    role = db.Column(db.String(50), default="Staff")
    status = db.Column(db.String(50), default="active")
    access = db.Column(db.String(80), default="Full (Admin)")
    fullAccess = db.Column(db.Boolean, default=True)
    password_hash = db.Column(db.String(255), nullable=False)

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode("utf-8")

    def check_password(self, password):
        if self.password_hash.startswith("$2b$") or self.password_hash.startswith("$2a$"):
            return bcrypt.check_password_hash(self.password_hash, password)
        return self.password_hash == password

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "name": self.name,
            "firstName": self.firstName,
            "lastName": self.lastName,
            "email": self.email,
            "role": self.role,
            "status": self.status,
            "access": self.access,
            "fullAccess": self.fullAccess
        }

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

class Checklist(db.Model):
    __tablename__ = "checklists"

    id = db.Column(db.Integer, primary_key=True)
    masId = db.Column(db.Integer, default=1)
    equipmentCode = db.Column(db.String(100), nullable=False)
    equipmentName = db.Column(db.String(255), default="")
    checkpointTitle = db.Column(db.String(255), nullable=False)
    checkType = db.Column(db.String(100), default="Visual & Functional")
    inspectionCriteria = db.Column(db.Text, default="")
    severity = db.Column(db.String(50), default="Critical")
    status = db.Column(db.String(50), default="Active")
    date = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "masId": self.masId,
            "equipmentCode": self.equipmentCode,
            "equipmentName": self.equipmentName,
            "checkpointTitle": self.checkpointTitle,
            "checkType": self.checkType,
            "inspectionCriteria": self.inspectionCriteria,
            "severity": self.severity,
            "status": self.status,
            "date": self.date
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
