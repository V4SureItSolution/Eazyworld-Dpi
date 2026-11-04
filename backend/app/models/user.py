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

