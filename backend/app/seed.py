import json
from sqlalchemy import inspect, text
from app.extensions import db
import app.models  # noqa: F401 - ensure all models are registered on db.metadata
from app.models import (
    Candidate, Equipment, TpiInspection, RenewalRecord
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
                        t_str = str(col_type).lower()
                        is_mysql_no_default = (
                            db.engine.dialect.name == "mysql"
                            and any(k in t_str for k in ("text", "blob", "json", "geometry"))
                        )
                        # Determine safe default for MySQL / SQLite / Postgres
                        default_clause = ""
                        if is_mysql_no_default:
                            default_clause = "NULL"
                        elif col.default is not None and hasattr(col.default, "arg") and col.default.arg is not None:
                            val = col.default.arg
                            if isinstance(val, bool):
                                default_clause = f"DEFAULT {1 if val else 0}"
                            elif isinstance(val, (int, float)):
                                default_clause = f"DEFAULT {val}"
                            elif isinstance(val, str):
                                default_clause = f"DEFAULT '{val}'"
                        elif not col.nullable:
                            if "int" in t_str or "float" in t_str or "decimal" in t_str:
                                default_clause = "DEFAULT 0"
                            elif "bool" in t_str:
                                default_clause = "DEFAULT 0"
                            else:
                                default_clause = "DEFAULT ''"
                        else:
                            default_clause = "NULL"

                        quoter = db.engine.dialect.identifier_preparer.quote
                        sql = f"ALTER TABLE {quoter(table_name)} ADD COLUMN {quoter(col.name)} {col_type} {default_clause}"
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
