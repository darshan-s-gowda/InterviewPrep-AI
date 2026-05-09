"""
Database Models for InterviewPrep AI Agent
Defines all database tables using SQLAlchemy ORM
"""

from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json

# Create the SQLAlchemy instance
# This will be initialized with the Flask app in app.py
db = SQLAlchemy()


class User(db.Model):
    """
    User model - stores registered user information.
    Each user can have many interview sessions and analytics records.
    """
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    profile_picture = db.Column(db.String(500), nullable=True)
    target_role = db.Column(db.String(100), nullable=True)  # e.g. "Software Engineer"
    experience_level = db.Column(db.String(50), default="beginner")  # beginner/intermediate/expert
    preferred_language = db.Column(db.String(20), default="english")  # english/hindi/kannada
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime, nullable=True)

    # Relationships - one user has many sessions and resumes
    sessions = db.relationship("InterviewSession", backref="user", lazy=True, cascade="all, delete-orphan")
    resumes = db.relationship("Resume", backref="user", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        """Convert user object to dictionary for JSON responses."""
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "target_role": self.target_role,
            "experience_level": self.experience_level,
            "preferred_language": self.preferred_language,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f"<User {self.email}>"


class InterviewSession(db.Model):
    """
    Interview Session model - records each mock interview attempt.
    Contains questions asked, answers given, and AI evaluations.
    """
    __tablename__ = "interview_sessions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    job_role = db.Column(db.String(100), nullable=False)
    interview_type = db.Column(db.String(50), default="technical")  # technical/behavioral/hr
    difficulty = db.Column(db.String(20), default="medium")  # easy/medium/hard
    language = db.Column(db.String(20), default="english")
    overall_score = db.Column(db.Float, default=0.0)  # Average score 0-100
    total_questions = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default="in_progress")  # in_progress/completed
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)

    # Relationship: one session has many question-answer pairs
    qa_pairs = db.relationship("QuestionAnswer", backref="session", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "job_role": self.job_role,
            "interview_type": self.interview_type,
            "difficulty": self.difficulty,
            "language": self.language,
            "overall_score": self.overall_score,
            "total_questions": self.total_questions,
            "status": self.status,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }

    def __repr__(self):
        return f"<InterviewSession {self.id} - {self.job_role}>"


class QuestionAnswer(db.Model):
    """
    Question-Answer model - stores each individual question with user's answer
    and the AI's evaluation of that answer.
    """
    __tablename__ = "question_answers"

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey("interview_sessions.id"), nullable=False)
    question_number = db.Column(db.Integer, nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    question_category = db.Column(db.String(50))  # e.g. "algorithms", "leadership"
    user_answer = db.Column(db.Text, nullable=True)
    ai_score = db.Column(db.Float, nullable=True)  # Score 0-100
    ai_strengths = db.Column(db.Text, nullable=True)   # JSON array stored as string
    ai_weaknesses = db.Column(db.Text, nullable=True)  # JSON array stored as string
    ai_improved_answer = db.Column(db.Text, nullable=True)
    ai_feedback = db.Column(db.Text, nullable=True)
    time_taken_seconds = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def get_strengths(self):
        """Parse strengths JSON string back to list."""
        try:
            return json.loads(self.ai_strengths) if self.ai_strengths else []
        except:
            return []

    def get_weaknesses(self):
        """Parse weaknesses JSON string back to list."""
        try:
            return json.loads(self.ai_weaknesses) if self.ai_weaknesses else []
        except:
            return []

    def to_dict(self):
        return {
            "id": self.id,
            "session_id": self.session_id,
            "question_number": self.question_number,
            "question_text": self.question_text,
            "question_category": self.question_category,
            "user_answer": self.user_answer,
            "ai_score": self.ai_score,
            "ai_strengths": self.get_strengths(),
            "ai_weaknesses": self.get_weaknesses(),
            "ai_improved_answer": self.ai_improved_answer,
            "ai_feedback": self.ai_feedback,
            "time_taken_seconds": self.time_taken_seconds,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Resume(db.Model):
    """
    Resume model - stores uploaded resume files and their AI analysis.
    """
    __tablename__ = "resumes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=True)  # Size in bytes
    overall_score = db.Column(db.Float, nullable=True)  # AI resume score 0-100
    skills_found = db.Column(db.Text, nullable=True)    # JSON array of detected skills
    suggestions = db.Column(db.Text, nullable=True)     # JSON array of improvement tips
    analysis_summary = db.Column(db.Text, nullable=True)
    job_match_score = db.Column(db.Float, nullable=True)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
    analyzed = db.Column(db.Boolean, default=False)

    def get_skills(self):
        try:
            return json.loads(self.skills_found) if self.skills_found else []
        except:
            return []

    def get_suggestions(self):
        try:
            return json.loads(self.suggestions) if self.suggestions else []
        except:
            return []

    def to_dict(self):
        return {
            "id": self.id,
            "filename": self.filename,
            "file_size": self.file_size,
            "overall_score": self.overall_score,
            "skills_found": self.get_skills(),
            "suggestions": self.get_suggestions(),
            "analysis_summary": self.analysis_summary,
            "job_match_score": self.job_match_score,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
            "analyzed": self.analyzed,
        }


class Analytics(db.Model):
    """
    Analytics model - tracks user's performance metrics over time.
    Used to generate charts and progress reports on the dashboard.
    """
    __tablename__ = "analytics"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    date = db.Column(db.Date, default=datetime.utcnow().date)
    sessions_completed = db.Column(db.Integer, default=0)
    avg_score = db.Column(db.Float, default=0.0)
    total_questions_answered = db.Column(db.Integer, default=0)
    skills_improved = db.Column(db.Text, nullable=True)  # JSON array
    streak_days = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "date": self.date.isoformat() if self.date else None,
            "sessions_completed": self.sessions_completed,
            "avg_score": self.avg_score,
            "total_questions_answered": self.total_questions_answered,
            "streak_days": self.streak_days,
        }
