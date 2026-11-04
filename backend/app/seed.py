import json
from sqlalchemy import inspect, text
from app.extensions import db
from app.models import (
    User, TrainingTitle, BatchNo, OrganizationDetail, CompanyInfo,
    Trainer, WorkLocation, Project, DrivingLicense, Candidate,
    Equipment, Checklist, TpiInspection, EvaluationRecord, RenewalRecord
)

def sync_missing_columns():
    """
    Checks existing tables (e.g. pre-existing MySQL tables) for any missing columns defined in the models.
    Automatically issues ALTER TABLE ... ADD COLUMN so the application does not fail with error 1054.
    """
    try:
        inspector = inspect(db.engine)
        for table_name, table in db.metadata.tables.items():
            if inspector.has_table(table_name):
                existing_cols = {col["name"].lower() for col in inspector.get_columns(table_name)}
                for col in table.columns:
                    if col.name.lower() not in existing_cols:
                        col_type = col.type.compile(db.engine.dialect)
                        # Determine safe default for MySQL
                        default_clause = ""
                        if col.default is not None and hasattr(col.default, "arg") and col.default.arg is not None:
                            val = col.default.arg
                            if isinstance(val, bool):
                                default_clause = f"DEFAULT {1 if val else 0}"
                            elif isinstance(val, (int, float)):
                                default_clause = f"DEFAULT {val}"
                            elif isinstance(val, str):
                                default_clause = f"DEFAULT '{val}'"
                        elif not col.nullable:
                            t_str = str(col_type).lower()
                            if "int" in t_str or "float" in t_str or "decimal" in t_str:
                                default_clause = "DEFAULT 0"
                            elif "bool" in t_str:
                                default_clause = "DEFAULT 0"
                            else:
                                default_clause = "DEFAULT ''"
                        else:
                            default_clause = "NULL"

                        sql = f"ALTER TABLE `{table_name}` ADD COLUMN `{col.name}` {col_type} {default_clause}"
                        try:
                            with db.engine.connect() as conn:
                                conn.execute(text(sql))
                                conn.commit()
                        except Exception as alter_err:
                            print(f"[Schema Sync] Could not add column '{col.name}' to '{table_name}': {alter_err}")
    except Exception as e:
        print(f"[Schema Sync] Column sync warning: {e}")

def seed_database():
    db.create_all()
    sync_missing_columns()

    # 1. Seed Users
    admin_users_to_seed = [
        {
            "username": "admin1",
            "name": "SANTHOSH K",
            "firstName": "SANTHOSH",
            "lastName": "K",
            "email": "santhosh.k@eazyworldengineering.com",
            "role": "Admin",
            "status": "active",
            "access": "Full (Admin)",
            "fullAccess": True
        },
        {
            "username": "admin",
            "name": "RAMA KRISHNAN",
            "firstName": "RAMA",
            "lastName": "KRISHNAN",
            "email": "ramakrishnan@eazyworldengineering.com",
            "role": "Admin",
            "status": "active",
            "access": "Full (Admin)",
            "fullAccess": True
        }
    ]

    for user_info in admin_users_to_seed:
        existing = User.query.filter(
            (User.username == user_info["username"]) | (User.email == user_info["email"])
        ).first()
        if not existing:
            new_admin = User(**user_info)
            new_admin.set_password("password123")
            db.session.add(new_admin)
    db.session.commit()

    # 2. Seed Training Titles
    if TrainingTitle.query.count() == 0:
        titles_data = [
            {"masId": 14, "title": "BASIC RIGGING & SLINGING", "status": "Active", "date": "01/09/2026"},
            {"masId": 15, "title": "SAFE OPERATION OF OVERHEAD CRANE", "status": "Active", "date": "01/09/2026"},
            {"masId": 16, "title": "SAFE OPERATION OF FORKLIFT", "status": "Active", "date": "01/09/2026"},
            {"masId": 17, "title": "CONFINED SPACE ENTRY & RESCUE", "status": "Active", "date": "01/09/2026"},
            {"masId": 18, "title": "WORKING AT HEIGHT & FALL PROTECTION", "status": "Active", "date": "01/09/2026"},
            {"masId": 19, "title": "DEFENSIVE DRIVING TRAINING", "status": "Active", "date": "01/09/2026"},
            {"masId": 20, "title": "HOT WORK SAFETY & FIRE PREVENTION", "status": "Active", "date": "01/09/2026"}
        ]
        for item in titles_data:
            db.session.add(TrainingTitle(**item))
        db.session.commit()

    # 3. Seed Batch Numbers
    if BatchNo.query.count() == 0:
        batches_data = [
            {"masId": 9104, "batchNo": "EW-2026-B01", "city": "CHENNAI", "status": "Active", "date": "01/09/2026"},
            {"masId": 9105, "batchNo": "EW-2026-B02", "city": "COIMBATORE", "status": "Active", "date": "01/09/2026"},
            {"masId": 9106, "batchNo": "EW-2026-B03", "city": "SRIPERUMBUDUR", "status": "Active", "date": "01/09/2026"},
            {"masId": 9107, "batchNo": "EW-2026-B04", "city": "BANGALORE", "status": "Active", "date": "01/09/2026"},
            {"masId": 9108, "batchNo": "EW-2026-B05", "city": "HYDERABAD", "status": "Active", "date": "01/09/2026"}
        ]
        for item in batches_data:
            db.session.add(BatchNo(**item))
        db.session.commit()

    # 4. Seed Organization Details
    if OrganizationDetail.query.count() == 0:
        orgs_data = [
            {"masId": 14, "name": "LARSEN & TOUBRO LIMITED", "code": "L&T-INFRA", "status": "Active", "date": "01/09/2026"},
            {"masId": 15, "name": "HYUNDAI MOTOR INDIA LTD", "code": "HMIL-AUTO", "status": "Active", "date": "01/09/2026"},
            {"masId": 16, "name": "TATA PROJECTS LIMITED", "code": "TPL-EPC", "status": "Active", "date": "01/09/2026"},
            {"masId": 17, "name": "CHENNAI PORT TRUST", "code": "CPT-GOV", "status": "Active", "date": "01/09/2026"}
        ]
        for item in orgs_data:
            db.session.add(OrganizationDetail(**item))
        db.session.commit()

    # 5. Seed Company Info
    if CompanyInfo.query.count() == 0:
        companies_data = [
            {"name": "Eazyworld Engineering Solutions Pvt Ltd", "code": "EWS-001", "status": "Active"},
            {"name": "Eazyworld Safety Academy", "code": "EWS-002", "status": "Active"}
        ]
        for item in companies_data:
            db.session.add(CompanyInfo(**item))
        db.session.commit()

    # 6. Seed Trainers
    if Trainer.query.count() == 0:
        trainers_data = [
            {"masId": 1, "name": "RAMA KRISHNAN", "code": "TR-01", "status": "Active", "date": "01/09/2026"},
            {"masId": 2, "name": "SANTHOSH K", "code": "TR-02", "status": "Active", "date": "01/09/2026"},
            {"masId": 3, "name": "ARUNACHALAM P", "code": "TR-03", "status": "Active", "date": "01/09/2026"},
            {"masId": 4, "name": "PRAVEEN KUMAR", "code": "TR-04", "status": "Active", "date": "01/09/2026"}
        ]
        for item in trainers_data:
            db.session.add(Trainer(**item))
        db.session.commit()

    # 7. Seed Work Locations
    if WorkLocation.query.count() == 0:
        locations_data = [
            {"masId": 3, "locationName": "THOUSAND LIGHTS", "contractNo": "UAA 02", "incharge": "MR.BALA MURUGAN", "status": "Active", "date": "01/09/2026"},
            {"masId": 6, "locationName": "SHENOY NAGAR", "contractNo": "UAA 05", "incharge": "MR.KARTHIKEYAN", "status": "Active", "date": "01/09/2026"},
            {"masId": 8, "locationName": "CASTING YARD-THIRUVERKADU", "contractNo": "UAA 05", "incharge": "MR.VENUGOPAL REDDY", "status": "Active", "date": "01/09/2026"},
            {"masId": 9, "locationName": "PACHAYAPPA COLLEGE", "contractNo": "UAA 04", "incharge": "MR.MUNIYANDI", "status": "Active", "date": "01/09/2026"},
            {"masId": 12, "locationName": "LIC", "contractNo": "-", "incharge": "MR.JAISHANKAR", "status": "Active", "date": "01/09/2026"},
            {"masId": 14, "locationName": "CENTRAL", "contractNo": "UAA 01", "incharge": "MR.NAGA SESHU", "status": "Active", "date": "01/09/2026"},
            {"masId": 17, "locationName": "THIRUVERKADU-REVAR YARD", "contractNo": "UAA 05", "incharge": "MR.VENUGOPAL REDDY", "status": "Active", "date": "01/09/2026"},
            {"masId": 18, "locationName": "SAIDAPET", "contractNo": "UAA 03", "incharge": "MR.RAMESH", "status": "Active", "date": "01/09/2026"}
        ]
        for item in locations_data:
            db.session.add(WorkLocation(**item))
        db.session.commit()

    # 8. Seed Projects
    if Project.query.count() == 0:
        projects_data = [
            {"masId": 1, "projectName": "CMRL", "status": "Active", "date": "25/02/2020"},
            {"masId": 2, "projectName": "MMRCL", "status": "Active", "date": "25/02/2020"},
            {"masId": 3, "projectName": "BMRCL", "status": "Active", "date": "24/10/2020"},
            {"masId": 4, "projectName": "CMRL PHASE 2", "status": "Active", "date": "06/10/2021"},
            {"masId": 5, "projectName": "ANDRITZ TECHNOLOGIES", "status": "Active", "date": "14/12/2024"},
            {"masId": 6, "projectName": "TATA PROJECTS LIMITED CPRR - P", "status": "Active", "date": "18/07/2025"},
            {"masId": 7, "projectName": "VIDVEDAA PVT LTD", "status": "Active", "date": "06/06/2026"}
        ]
        for item in projects_data:
            db.session.add(Project(**item))
        db.session.commit()

    # 9. Seed Driving Licenses
    if DrivingLicense.query.count() == 0:
        licenses_data = [
            {"masId": 1, "type": "LMV", "status": "Active", "date": "04/04/2023"},
            {"masId": 2, "type": "LMV TRANS", "status": "Active", "date": "04/04/2023"},
            {"masId": 3, "type": "TRANS", "status": "Active", "date": "04/04/2023"},
            {"masId": 4, "type": "HMV", "status": "Active", "date": "04/04/2023"},
            {"masId": 5, "type": "HTV", "status": "Active", "date": "04/04/2023"},
            {"masId": 6, "type": "NIL", "status": "Active", "date": "04/04/2023"},
            {"masId": 7, "type": "CRANE", "status": "Active", "date": "04/08/2023"},
            {"masId": 8, "type": "LDRXCV", "status": "Active", "date": "25/08/2023"}
        ]
        for item in licenses_data:
            db.session.add(DrivingLicense(**item))
        db.session.commit()

    # 10. Seed Equipments
    if Equipment.query.count() == 0:
        equipments_data = [
            {"masId": 1, "name": "MOBILE CRANE (HYDRAULIC)", "code": "EQ-CRN-01", "category": "Lifting Equipment", "checkpoints": 8, "status": "Active", "date": "21/11/2014"},
            {"masId": 2, "name": "FORKLIFT (3.5T)", "code": "EQ-FL-04", "category": "Material Handling", "checkpoints": 6, "status": "Active", "date": "21/11/2014"},
            {"masId": 3, "name": "TOWER CRANE", "code": "EQ-TCR-02", "category": "Lifting Equipment", "checkpoints": 10, "status": "Active", "date": "01/04/2015"},
            {"masId": 4, "name": "OVERHEAD GANTRY CRANE", "code": "EQ-OH-07", "category": "Heavy Machinery", "checkpoints": 7, "status": "Active", "date": "21/11/2014"},
            {"masId": 5, "name": "HYDRAULIC EXCAVATOR", "code": "EQ-EXC-03", "category": "Heavy Machinery", "checkpoints": 9, "status": "Active", "date": "01/02/2014"},
            {"masId": 6, "name": "BOOM PLACER", "code": "EQ-BP-05", "category": "Lifting Equipment", "checkpoints": 6, "status": "Active", "date": "05/02/2014"},
            {"masId": 7, "name": "AERIAL WORK PLATFORM (SCISSOR LIFT)", "code": "EQ-AWP-09", "category": "Safety & Lifting", "checkpoints": 8, "status": "Active", "date": "03/04/2014"}
        ]
        for item in equipments_data:
            db.session.add(Equipment(**item))
        db.session.commit()

    # 11. Seed Checklists
    if Checklist.query.count() == 0:
        checklists_data = [
            {"masId": 101, "equipmentCode": "EQ-CRN-01", "equipmentName": "MOBILE CRANE (HYDRAULIC)", "checkpointTitle": "Wire Rope & Hoist Drum Condition", "checkType": "Visual & Functional", "inspectionCriteria": "Inspect for kinks, bird-caging, broken wires, and drum spooling.", "severity": "Critical", "status": "Active", "date": "21/11/2014"},
            {"masId": 102, "equipmentCode": "EQ-CRN-01", "equipmentName": "MOBILE CRANE (HYDRAULIC)", "checkpointTitle": "Anti-Two-Block (A2B) Limit Switch", "checkType": "Safety Device", "inspectionCriteria": "Test switch cut-off action to prevent hook block collision with boom tip.", "severity": "Critical", "status": "Active", "date": "21/11/2014"},
            {"masId": 103, "equipmentCode": "EQ-CRN-01", "equipmentName": "MOBILE CRANE (HYDRAULIC)", "checkpointTitle": "Outrigger Extension & Hydraulic Locks", "checkType": "Mechanical & Hydraulic", "inspectionCriteria": "Ensure full outrigger beam extension and zero cylinder creep or hydraulic leaks.", "severity": "Major", "status": "Active", "date": "21/11/2014"},
            {"masId": 104, "equipmentCode": "EQ-FL-04", "equipmentName": "FORKLIFT (3.5T)", "checkpointTitle": "Forks & Mast Assembly Inspection", "checkType": "Visual", "inspectionCriteria": "Check forks for heel cracks, deflection, and excessive wear at blade heel.", "severity": "Critical", "status": "Active", "date": "01/04/2015"},
            {"masId": 105, "equipmentCode": "EQ-FL-04", "equipmentName": "FORKLIFT (3.5T)", "checkpointTitle": "Service & Parking Brake Operation", "checkType": "Functional", "inspectionCriteria": "Test full holding power on slope and positive braking pedal response.", "severity": "Critical", "status": "Active", "date": "01/04/2015"},
            {"masId": 106, "equipmentCode": "EQ-FL-04", "equipmentName": "FORKLIFT (3.5T)", "checkpointTitle": "Audible Reverse Alarm & Flashing Beacon", "checkType": "Electrical & Safety", "inspectionCriteria": "Verify audible alarm sound level and strobe beacon illumination.", "severity": "Minor", "status": "Active", "date": "01/04/2015"}
        ]
        for item in checklists_data:
            db.session.add(Checklist(**item))
        db.session.commit()

    # 12. Seed TPI Inspections
    if TpiInspection.query.count() == 0:
        insp1 = TpiInspection(
            inspectionCode="EW-INSP-2026-001",
            templateId="fall_arrester",
            documentTitle="Checklist for Fall Arrester",
            documentNo="EW/TPI/CHK/01",
            revision="00",
            effectiveDate="2026-01-01",
            siteLocation="Chennai Port Trust Yard-4",
            inspectionDate="2026-04-12",
            customerName="L&T CONSTRUCTION & INFRASTRUCTURE",
            customerAddress="Mount Poonamallee Road, Manapakkam, Chennai - 600089",
            makeAndModel="KARAM / PCGS-10",
            assetCode="FA-LNT-014",
            particulars_json=json.dumps({
                "batchNo": "B-2023-884",
                "mfgDate": "2023-08-15",
                "wireRopeLengthDia": "10 Mtr / 4.5 mm",
                "tensileStrength": "15 kN / Galvanized Steel",
                "hookType": "Snap Hook"
            }),
            checkpoints_json=json.dumps([
                {"sNo": 1, "checkpoint": "Identification of Equipment", "result": "OK", "remarks": "Serial tag legible"},
                {"sNo": 2, "checkpoint": "Structural integrity", "result": "OK", "remarks": "Housing intact"},
                {"sNo": 3, "checkpoint": "Locking mechanism", "result": "OK", "remarks": "Positive lock verified"}
            ]),
            overallStatus="ACCEPTABLE",
            nextInspectionDue="2027-04-11",
            additionalRemarks="Passed visual and retraction test. Safe for site deployment.",
            siteAuthorizedPerson_json=json.dumps({"name": "K. RAJESH KUMAR", "designation": "Site Safety Manager", "date": "2026-04-12"}),
            inspector_json=json.dumps({"name": "RAMA KRISHNAN", "designation": "Lead TPI Inspector", "date": "2026-04-12"})
        )

        insp2 = TpiInspection(
            inspectionCode="EW-INSP-2026-002",
            templateId="shackle",
            documentTitle="Checklist for Shackle",
            documentNo="EW/TPI/CHK/02",
            revision="00",
            effectiveDate="2026-01-01",
            siteLocation="Hyundai Heavy Yard, Sriperumbudur",
            inspectionDate="2026-04-14",
            customerName="HYUNDAI MOTOR INDIA LIMITED",
            customerAddress="Plot No. H-1, SIPCOT Industrial Park, Irrungattukottai, Sriperumbudur - 602105",
            makeAndModel="CROSBY / G-209",
            assetCode="SHK-HY-009",
            particulars_json=json.dumps({
                "shackleType": "Bow Shackle",
                "shankPinDia": "22 mm / 25 mm",
                "pinType": "Screw Type",
                "capacity": "4.75 Ton WLL",
                "mfgDate": "2022-11-20"
            }),
            checkpoints_json=json.dumps([
                {"sNo": 1, "checkpoint": "Any Cracks or Shape Change", "result": "OK", "remarks": "No cracks detected"},
                {"sNo": 2, "checkpoint": "Any Modification (ie Welding Evidence)", "result": "OK", "remarks": "Original forging"}
            ]),
            overallStatus="ACCEPTABLE",
            nextInspectionDue="2027-04-13",
            additionalRemarks="Bow shackle conforms to ASME B30.26 standards. Approved for lifting operations.",
            siteAuthorizedPerson_json=json.dumps({"name": "M. SURESH", "designation": "Rigging Supervisor", "date": "2026-04-14"}),
            inspector_json=json.dumps({"name": "SANTHOSH K", "designation": "EHS Lead Engineer", "date": "2026-04-14"})
        )
        db.session.add_all([insp1, insp2])
        db.session.commit()

    # 13. Seed Evaluations List
    if EvaluationRecord.query.count() == 0:
        eval1 = EvaluationRecord(
            formTitle="SAFE OPERATION OF CRANE",
            operator="BABA NAIK.J",
            evaluationDate="2026-04-10",
            equipment="MOBILE CRANE (HYDRAULIC)",
            score="92%",
            result="Competent",
            details_json=json.dumps({"preCheck": "OK", "loadTest": "OK", "safetyAdherence": "Excellent"})
        )
        db.session.add(eval1)
        db.session.commit()

    # 14. Seed Renewal Records
    if RenewalRecord.query.count() == 0:
        renewals_data = [
            {"assetOrPersonName": "MOBILE CRANE (HYDRAULIC) - EQ-CRN-01", "type": "Equipment TPI", "certificateNo": "EW-CER-2025-108", "issueDate": "2025-05-10", "expiryDate": "2026-05-09", "status": "Due Soon", "remarks": "Annual third party load test due"},
            {"assetOrPersonName": "BABA NAIK.J (Heavy Crane Operator)", "type": "Competency Certificate", "certificateNo": "EW-OPR-2024-042", "issueDate": "2024-06-15", "expiryDate": "2026-06-14", "status": "Active", "remarks": "Renewal refresher training required"},
            {"assetOrPersonName": "FORKLIFT (3.5T) - EQ-FL-04", "type": "Equipment TPI", "certificateNo": "EW-CER-2025-144", "issueDate": "2025-04-20", "expiryDate": "2026-04-19", "status": "Expired", "remarks": "Urgent inspection required before deployment"}
        ]
        for item in renewals_data:
            db.session.add(RenewalRecord(**item))
        db.session.commit()

    # 15. Seed Candidates
    if Candidate.query.count() == 0:
        candidates_data = [
            {"regNo": "EW-REG-001", "batchNo": "EW-2026-B01", "name": "BABA NAIK.J", "company": "L&T CONSTRUCTION", "designation": "Crane Operator", "bloodGroup": "O+", "aadharNo": "XXXX-XXXX-1234", "mobile": "+91 9876543210", "email": "baba.naik@lnt.com", "status": "Active", "date": "01/09/2026"},
            {"regNo": "EW-REG-002", "batchNo": "EW-2026-B01", "name": "M. SURESH", "company": "HYUNDAI MOTORS", "designation": "Rigger", "bloodGroup": "B+", "aadharNo": "XXXX-XXXX-5678", "mobile": "+91 9845123456", "email": "suresh.m@hyundai.co.in", "status": "Active", "date": "01/09/2026"}
        ]
        for item in candidates_data:
            db.session.add(Candidate(**item))
        db.session.commit()
