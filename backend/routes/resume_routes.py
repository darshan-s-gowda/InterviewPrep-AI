"""
Resume Routes - Handles PDF resume upload, parsing, and AI analysis
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os
from uuid import uuid4
import json
from models.db import db, User, Resume
from services.ai_service import analyze_resume

resume_bp = Blueprint("resume", __name__)

# Allowed file types for upload
ALLOWED_EXTENSIONS = {"pdf"}


def allowed_file(filename):
    """Check if uploaded file has an allowed extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_text_from_pdf(filepath):
    """
    Extract text content from a PDF file.
    Uses PyPDF2 for text extraction.
    """
    text = ""
    try:
        import PyPDF2
        with open(filepath, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                text += page.extract_text() + "\n"
    except ImportError:
        # Try pdfplumber as fallback
        try:
            import pdfplumber
            with pdfplumber.open(filepath) as pdf:
                for page in pdf.pages:
                    text += (page.extract_text() or "") + "\n"
        except Exception as e:
            print(f"PDF extraction error: {e}")
            text = "Could not extract text from PDF."
    except Exception as e:
        print(f"PDF reading error: {e}")
        text = "Error reading PDF file."
    
    return text.strip()


@resume_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_resume():
    """
    Upload and analyze a resume PDF file.
    
    Form data:
    - file: PDF file
    - target_role: (optional) Job role to match against
    """
    user_id = get_jwt_identity()
    
    # Check if file was included in request
    if "file" not in request.files:
        return jsonify({"error": "No file provided. Please select a PDF file."}), 400
    
    file = request.files["file"]
    target_role = request.form.get("target_role", "")
    
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400
    
    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF files are allowed"}), 400
    
    # Secure the filename and save to uploads directory
    filename = secure_filename(file.filename)
    # Add user ID prefix to avoid filename conflicts between users
    unique_filename = f"user_{user_id}_{uuid4().hex}_{filename}"
    filepath = os.path.join(current_app.config["UPLOAD_FOLDER"], unique_filename)
    
    file.save(filepath)
    
    # Get file size
    file_size = os.path.getsize(filepath)
    
    # Extract text from PDF for AI analysis
    try:
        resume_text = extract_text_from_pdf(filepath)
    finally:
        if os.getenv("DISCARD_RESUME_FILES") == "true":
            os.remove(filepath)
            filepath = ""
    
    if not resume_text or len(resume_text) < 50:
        if filepath:
            os.remove(filepath)
        return jsonify({"error": "Could not read text from PDF. Please ensure it's not a scanned image."}), 400
    
    # Send to OpenRouter for analysis
    analysis = analyze_resume(resume_text, target_role)
    
    if analysis is None:
        if filepath:
            os.remove(filepath)
        return jsonify({"error": "Resume analysis unavailable. Please try again later."}), 503

    # Save resume record to database
    resume = Resume(
        user_id=int(user_id),
        filename=file.filename,
        file_path=filepath,
        file_size=file_size,
        overall_score=analysis.get("overall_score", 0),
        skills_found=json.dumps(analysis.get("skills_found", [])),
        suggestions=json.dumps(analysis.get("suggestions", [])),
        analysis_summary=analysis.get("summary", ""),
        job_match_score=analysis.get("job_match_score"),
        analyzed=True
    )
    
    db.session.add(resume)
    db.session.commit()
    
    return jsonify({
        "message": "Resume uploaded and analyzed successfully! 📄",
        "resume_id": resume.id,
        "analysis": {
            "overall_score": analysis.get("overall_score"),
            "job_match_score": analysis.get("job_match_score"),
            "summary": analysis.get("summary"),
            "skills_found": analysis.get("skills_found", []),
            "missing_skills": analysis.get("missing_skills", []),
            "suggestions": analysis.get("suggestions", []),
            "strengths": analysis.get("strengths", []),
            "ats_issues": analysis.get("ats_issues", []),
            "sections_found": analysis.get("sections_found", []),
            "sections_missing": analysis.get("sections_missing", []),
            "experience_years": analysis.get("experience_years", 0),
            "education_level": analysis.get("education_level", "Unknown")
        }
    }), 201


@resume_bp.route("/list", methods=["GET"])
@jwt_required()
def list_resumes():
    """Get all uploaded resumes for the current user."""
    user_id = get_jwt_identity()
    
    resumes = Resume.query.filter_by(user_id=int(user_id)).order_by(Resume.uploaded_at.desc()).all()
    
    return jsonify({
        "resumes": [r.to_dict() for r in resumes],
        "total": len(resumes)
    }), 200


@resume_bp.route("/<int:resume_id>", methods=["GET"])
@jwt_required()
def get_resume(resume_id):
    """Get details of a specific resume analysis."""
    user_id = get_jwt_identity()
    
    resume = Resume.query.filter_by(id=resume_id, user_id=int(user_id)).first()
    if not resume:
        return jsonify({"error": "Resume not found"}), 404
    
    return jsonify({"resume": resume.to_dict()}), 200


@resume_bp.route("/<int:resume_id>", methods=["DELETE"])
@jwt_required()
def delete_resume(resume_id):
    """Delete a resume and its file."""
    user_id = get_jwt_identity()
    
    resume = Resume.query.filter_by(id=resume_id, user_id=int(user_id)).first()
    if not resume:
        return jsonify({"error": "Resume not found"}), 404
    
    # Delete the actual file from disk
    try:
        if os.path.exists(resume.file_path):
            os.remove(resume.file_path)
    except Exception as e:
        print(f"File deletion error: {e}")
    
    db.session.delete(resume)
    db.session.commit()
    
    return jsonify({"message": "Resume deleted successfully"}), 200
