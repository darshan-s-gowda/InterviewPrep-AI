"""
Interview Routes - Handles mock interview sessions, questions, and evaluations
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
import json
from models.db import db, User, InterviewSession, QuestionAnswer
from services.ai_service import generate_interview_questions, evaluate_answer, generate_personalized_tips

interview_bp = Blueprint("interview", __name__)


@interview_bp.route("/generate-questions", methods=["POST"])
@jwt_required()
def generate_questions():
    """
    Generate AI interview questions for a specific job role.
    
    Body: { job_role, interview_type, difficulty, language, num_questions }
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    job_role = data.get("job_role", "Software Engineer")
    interview_type = data.get("interview_type", "technical")  # technical/behavioral/hr
    difficulty = data.get("difficulty", "medium")
    language = data.get("language", "english")
    try:
        num_questions = int(data.get("num_questions", 5))
        if not 1 <= num_questions <= 10:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({"error": "Choose 1 to 10 questions."}), 400  # Max 10 questions

    # Generate questions using OpenRouter
    questions = generate_interview_questions(job_role, interview_type, difficulty, language, num_questions)
    
    return jsonify({
        "questions": questions,
        "job_role": job_role,
        "interview_type": interview_type,
        "total": len(questions)
    }), 200


@interview_bp.route("/start-session", methods=["POST"])
@jwt_required()
def start_session():
    """
    Start a new mock interview session.
    Creates a session record in database and returns generated questions.
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    job_role = data.get("job_role", "Software Engineer")
    interview_type = data.get("interview_type", "technical")
    difficulty = data.get("difficulty", "medium")
    language = data.get("language", "english")
    try:
        num_questions = int(data.get("num_questions", 5))
        if not 1 <= num_questions <= 10:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({"error": "Choose 1 to 10 questions."}), 400
    
    # Generate questions from AI
    questions = generate_interview_questions(job_role, interview_type, difficulty, language, num_questions)
    
    # Create session in database
    session = InterviewSession(
        user_id=int(user_id),
        job_role=job_role,
        interview_type=interview_type,
        difficulty=difficulty,
        language=language,
        total_questions=len(questions),
        status="in_progress"
    )
    
    db.session.add(session)
    db.session.flush()  # Get the session ID without full commit
    
    # Pre-create question records (answers filled in later)
    for i, q in enumerate(questions):
        qa = QuestionAnswer(
            session_id=session.id,
            question_number=i + 1,
            question_text=q.get("question", ""),
            question_category=q.get("category", "General"),
        )
        db.session.add(qa)
    
    db.session.commit()
    
    return jsonify({
        "session_id": session.id,
        "questions": questions,
        "message": f"Interview session started! Good luck! 🍀"
    }), 201


@interview_bp.route("/submit-answer", methods=["POST"])
@jwt_required()
def submit_answer():
    """
    Submit an answer for AI evaluation.
    
    Body: { session_id, question_id, answer, time_taken_seconds }
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    session_id = data.get("session_id")
    question_id = data.get("question_id")
    answer = data.get("answer", "")
    time_taken = data.get("time_taken_seconds", 0)
    
    # Verify session belongs to this user
    session = InterviewSession.query.filter_by(id=session_id, user_id=int(user_id)).first()
    if not session:
        return jsonify({"error": "Session not found"}), 404
    
    if session.status != "in_progress":
        return jsonify({"error": "This interview is already complete."}), 409
    if not isinstance(answer, str) or not answer.strip():
        return jsonify({"error": "Enter an answer."}), 400

    # Find the question record
    qa = QuestionAnswer.query.filter_by(id=question_id, session_id=session_id).first()
    if not qa:
        return jsonify({"error": "Question not found"}), 404
    
    # Get AI evaluation using OpenRouter
    evaluation = evaluate_answer(
        question=qa.question_text,
        answer=answer,
        job_role=session.job_role,
        language=session.language
    )
    
    if evaluation is None:
        return jsonify({"error": "Evaluation unavailable. Your answer has not been scored. Please retry."}), 503

    # Save answer and evaluation to database
    qa.user_answer = answer
    qa.ai_score = evaluation["score"]
    qa.ai_strengths = json.dumps(evaluation["strengths"])
    qa.ai_weaknesses = json.dumps(evaluation["weaknesses"])
    qa.ai_improved_answer = evaluation["improved_answer"]
    qa.ai_feedback = evaluation["feedback"]
    qa.time_taken_seconds = time_taken
    
    db.session.commit()
    
    return jsonify({
        "evaluation": {
            "score": evaluation["score"],
            "strengths": evaluation["strengths"],
            "weaknesses": evaluation["weaknesses"],
            "improved_answer": evaluation["improved_answer"],
            "feedback": evaluation["feedback"],
            "key_points_missed": evaluation.get("key_points_missed", [])
        },
        "question_id": qa.id,
        "message": "Answer evaluated successfully!"
    }), 200


@interview_bp.route("/complete-session/<int:session_id>", methods=["POST"])
@jwt_required()
def complete_session(session_id):
    """
    Mark an interview session as complete and calculate final score.
    Also updates the analytics table for the user.
    """
    user_id = get_jwt_identity()
    
    session = InterviewSession.query.filter_by(id=session_id, user_id=int(user_id)).first()
    if not session:
        return jsonify({"error": "Session not found"}), 404
    
    # Prevent double-completion
    if session.status == "completed":
        return jsonify({
            "session": session.to_dict(),
            "overall_score": session.overall_score,
            "message": f"Session already completed! Score: {session.overall_score:.1f}/100 🎯"
        }), 200

    # Calculate overall score from all answered questions
    answered = QuestionAnswer.query.filter(
        QuestionAnswer.session_id == session_id,
        QuestionAnswer.ai_score != None
    ).all()
    
    if not answered:
        return jsonify({"error": "Submit at least one answer before finishing."}), 400
    avg_score = sum(q.ai_score for q in answered) / len(answered)
    session.overall_score = round(avg_score, 2)
    
    session.status = "completed"
    session.completed_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        "session": session.to_dict(),
        "overall_score": session.overall_score,
        "questions_answered": len(answered),
        "message": f"Interview completed! Your score: {session.overall_score:.1f}/100 🎯"
    }), 200


@interview_bp.route("/session/<int:session_id>", methods=["GET"])
@jwt_required()
def get_session(session_id):
    """Get full session details with all Q&A pairs."""
    user_id = get_jwt_identity()
    
    session = InterviewSession.query.filter_by(id=session_id, user_id=int(user_id)).first()
    if not session:
        return jsonify({"error": "Session not found"}), 404
    
    qa_pairs = QuestionAnswer.query.filter_by(session_id=session_id).order_by(QuestionAnswer.question_number).all()
    
    return jsonify({
        "session": session.to_dict(),
        "qa_pairs": [qa.to_dict() for qa in qa_pairs]
    }), 200


@interview_bp.route("/sessions", methods=["GET"])
@jwt_required()
def get_sessions():
    """Get all interview sessions for the current user."""
    user_id = get_jwt_identity()
    
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)
    
    sessions = InterviewSession.query.filter_by(
        user_id=int(user_id)
    ).order_by(InterviewSession.started_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        "sessions": [s.to_dict() for s in sessions.items],
        "total": sessions.total,
        "pages": sessions.pages,
        "current_page": sessions.page
    }), 200


@interview_bp.route("/tips", methods=["GET"])
@jwt_required()
def get_tips():
    """Get personalized interview tips based on user's performance."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    
    # Get user's recent performance data
    recent_sessions = InterviewSession.query.filter_by(
        user_id=int(user_id), status="completed"
    ).order_by(InterviewSession.completed_at.desc()).limit(5).all()
    
    avg_score = 0
    if recent_sessions:
        avg_score = sum(s.overall_score for s in recent_sessions) / len(recent_sessions)
    
    user_data = {
        "target_role": user.target_role or "Software Engineer",
        "avg_score": round(avg_score, 1),
        "experience_level": user.experience_level,
        "weak_areas": ["technical depth", "communication"] if avg_score < 70 else ["leadership", "system design"]
    }
    
    tips = generate_personalized_tips(user_data)
    
    return jsonify({"tips": tips}), 200
