"""
Authentication Routes - Handles user registration, login, and profile management
All passwords are hashed using bcrypt for security
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from models.db import db, User

# Create blueprint - groups related routes together
auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    """
    Register a new user account.
    
    Expected JSON body:
    {
        "name": "John Doe",
        "email": "john@example.com",
        "password": "securepassword",
        "target_role": "Software Engineer",      (optional)
        "experience_level": "beginner"           (optional)
    }
    """
    data = request.get_json()
    
    # Validate required fields
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    required_fields = ["name", "email", "password"]
    for field in required_fields:
        if not data.get(field):
            return jsonify({"error": f"'{field}' is required"}), 400
    
    # Check if email already exists
    existing_user = User.query.filter_by(email=data["email"].lower()).first()
    if existing_user:
        return jsonify({"error": "Email already registered. Please login."}), 409
    
    # Validate password length
    if len(data["password"]) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    
    # Create new user with hashed password
    new_user = User(
        name=data["name"].strip(),
        email=data["email"].lower().strip(),
        password_hash=generate_password_hash(data["password"]),
        target_role=data.get("target_role", ""),
        experience_level=data.get("experience_level", "beginner"),
        preferred_language=data.get("preferred_language", "english"),
    )
    
    try:
        db.session.add(new_user)
        db.session.commit()
        
        # Generate JWT token immediately after registration
        access_token = create_access_token(identity=str(new_user.id))
        
        return jsonify({
            "message": "Account created successfully! Welcome to InterviewPrep AI 🎉",
            "access_token": access_token,
            "user": new_user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"Registration error: {e}")
        return jsonify({"error": "Failed to create account. Please try again."}), 500


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Login with email and password.
    Returns JWT access token on success.
    """
    data = request.get_json()
    
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    email = data.get("email", "").lower().strip()
    password = data.get("password", "")
    
    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400
    
    # Find user by email
    user = User.query.filter_by(email=email).first()
    
    # Check if user exists and password matches
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password"}), 401
    
    # Update last login timestamp
    user.last_login = datetime.utcnow()
    db.session.commit()
    
    # Generate JWT token (valid for 24 hours as configured in app.py)
    access_token = create_access_token(identity=str(user.id))
    
    return jsonify({
        "message": f"Welcome back, {user.name}! 👋",
        "access_token": access_token,
        "user": user.to_dict()
    }), 200


@auth_bp.route("/profile", methods=["GET"])
@jwt_required()  # This decorator requires a valid JWT token
def get_profile():
    """
    Get current user's profile information.
    Requires Authorization: Bearer <token> header.
    """
    # get_jwt_identity() extracts user ID from the token
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    return jsonify({"user": user.to_dict()}), 200


@auth_bp.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    """
    Update user's profile information.
    """
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    data = request.get_json()
    
    # Update only provided fields
    if "name" in data:
        user.name = data["name"].strip()
    if "target_role" in data:
        user.target_role = data["target_role"]
    if "experience_level" in data:
        user.experience_level = data["experience_level"]
    if "preferred_language" in data:
        user.preferred_language = data["preferred_language"]
    
    try:
        db.session.commit()
        return jsonify({
            "message": "Profile updated successfully!",
            "user": user.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Failed to update profile"}), 500


@auth_bp.route("/change-password", methods=["POST"])
@jwt_required()
def change_password():
    """Change user's password after verifying current password."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    
    data = request.get_json()
    current_password = data.get("current_password")
    new_password = data.get("new_password")
    
    if not current_password or not new_password:
        return jsonify({"error": "Both current and new passwords are required"}), 400
    
    if not check_password_hash(user.password_hash, current_password):
        return jsonify({"error": "Current password is incorrect"}), 401
    
    if len(new_password) < 6:
        return jsonify({"error": "New password must be at least 6 characters"}), 400
    
    user.password_hash = generate_password_hash(new_password)
    db.session.commit()
    
    return jsonify({"message": "Password changed successfully!"}), 200
