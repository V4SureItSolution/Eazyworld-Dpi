from flask import jsonify, request
from app.extensions import db
from app.models import User
from . import main

# ==============================================================================
# USER MANAGEMENT ROUTES
# ==============================================================================
@main.route("/api/users", methods=["GET"])
def get_users():
    users = User.query.order_by(User.id.desc()).all()
    return jsonify([u.to_dict() for u in users]), 200

@main.route("/api/users", methods=["POST"])
def create_user():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password = str(data.get("password") or "password123").strip()

    if not username or not email:
        return jsonify({"error": "Username and email are required"}), 400

    if User.query.filter((User.username.ilike(username)) | (User.email.ilike(email))).first():
        return jsonify({"error": f"User '{username}' or email '{email}' already exists"}), 409

    name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip() or username

    user = User(
        username=username,
        name=name,
        firstName=data.get("firstName", ""),
        lastName=data.get("lastName", ""),
        email=email,
        role=data.get("role", "Staff"),
        status=data.get("status", "active").lower(),
        access=f"Full ({data.get('role', 'Staff')})" if data.get("fullAccess", True) else "Restricted",
        fullAccess=bool(data.get("fullAccess", True))
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User created successfully", "user": user.to_dict()}), 201

@main.route("/api/users/<string:username>", methods=["PUT"])
def update_user(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    data = request.get_json() or {}
    if "email" in data:
        user.email = data["email"].strip()
    if "firstName" in data:
        user.firstName = data["firstName"].strip()
    if "lastName" in data:
        user.lastName = data["lastName"].strip()
    if "role" in data:
        user.role = data["role"].strip()
        user.access = f"Full ({user.role})" if user.fullAccess else "Restricted"
    if "status" in data:
        user.status = data["status"].strip().lower()
    if "fullAccess" in data:
        user.fullAccess = bool(data["fullAccess"])
        user.access = f"Full ({user.role})" if user.fullAccess else "Restricted"
    if "password" in data and data["password"]:
        user.set_password(str(data["password"]).strip())

    user.name = f"{user.firstName} {user.lastName}".strip() or user.username
    db.session.commit()

    return jsonify({"message": "User updated successfully", "user": user.to_dict()}), 200

@main.route("/api/users/<string:username>", methods=["DELETE"])
def delete_user(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": f"User '{username}' deleted successfully"}), 200

@main.route("/api/users/<string:username>/reset-password", methods=["POST"])
def reset_password(username):
    user = User.query.filter(User.username.ilike(username)).first()
    if not user:
        return jsonify({"error": f"User '{username}' not found"}), 404

    data = request.get_json() or {}
    new_password = str(data.get("password") or "password123").strip()
    user.set_password(new_password)
    db.session.commit()

    return jsonify({"message": f"Password for '{username}' was reset successfully"}), 200

