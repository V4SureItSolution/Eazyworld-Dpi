from flask import jsonify, request
from app.extensions import db
from app.models import User
from . import main

@main.route("/")
def home():
    return jsonify({
        "name": "EazyWorld EHS Backend API",
        "version": "2.0.0",
        "status": "online"
    })

@main.route("/api/test")
def test():
    return jsonify({"message": "API is online and responding normally!"})

# ==============================================================================
# AUTHENTICATION ROUTES
# ==============================================================================
@main.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    email = data.get("email", "").strip()
    password = str(data.get("password", "")).strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    username = data.get("username") or email.split("@")[0]
    username = username.strip()

    existing = User.query.filter((User.email.ilike(email)) | (User.username.ilike(username))).first()
    if existing:
        return jsonify({"error": "User with this email or username already exists"}), 409

    name = data.get("name") or f"{data.get('firstName', '')} {data.get('lastName', '')}".strip() or username

    user = User(
        username=username,
        name=name,
        firstName=data.get("firstName", ""),
        lastName=data.get("lastName", ""),
        email=email,
        role=data.get("role", "Admin"),
        status=data.get("status", "active").lower(),
        access=data.get("access", "Full (Admin)"),
        fullAccess=bool(data.get("fullAccess", True))
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User registered successfully", "user": user.to_dict()}), 201

@main.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    login_id = (data.get("email") or data.get("username") or "").strip()
    password = str(data.get("password", "")).strip()

    if not login_id or not password:
        return jsonify({"error": "Please provide both username/email and password"}), 400

    user = User.query.filter(
        (User.email.ilike(login_id)) | (User.username.ilike(login_id))
    ).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    if user.status.lower() != "active":
        return jsonify({"error": "This account is inactive. Please contact your system administrator."}), 403

    return jsonify({
        "message": "Login successful",
        "user": user.to_dict()
    }), 200

