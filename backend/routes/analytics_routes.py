"""
Analytics Routes - Dashboard data, performance metrics, and progress tracking
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import func
from models.db import db, User, InterviewSession, QuestionAnswer, Resume, Analytics

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard():
    """
    Get comprehensive dashboard data for the current user.
    Returns summary stats, recent sessions, performance trends, and charts data.
    """
    user_id = get_jwt_identity()
    uid = int(user_id)
    
    # ── Summary Statistics ────────────────────────────────────────────────────

    total_sessions = InterviewSession.query.filter_by(user_id=uid).count()
    completed_sessions = InterviewSession.query.filter_by(user_id=uid, status="completed").count()
    
    # Total questions answered (with actual answers)
    total_questions = db.session.query(QuestionAnswer).join(InterviewSession).filter(
        InterviewSession.user_id == uid,
        QuestionAnswer.user_answer != None
    ).count()
    
    # Average score across all completed sessions
    avg_score_result = db.session.query(func.avg(InterviewSession.overall_score)).filter(
        InterviewSession.user_id == uid,
        InterviewSession.status == "completed"
    ).scalar()
    avg_score = round(float(avg_score_result or 0), 1)
    
    # Best score ever
    best_score_result = db.session.query(func.max(InterviewSession.overall_score)).filter(
        InterviewSession.user_id == uid,
        InterviewSession.status == "completed"
    ).scalar()
    best_score = round(float(best_score_result or 0), 1)
    
    # Resume count
    resume_count = Resume.query.filter_by(user_id=uid).count()
    
    # ── Recent Sessions ────────────────────────────────────────────────────────

    recent_sessions = InterviewSession.query.filter_by(user_id=uid).order_by(
        InterviewSession.started_at.desc()
    ).limit(10).all()
    
    # ── Performance Over Time (last 30 days) ──────────────────────────────────

    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    sessions_last_month = InterviewSession.query.filter(
        InterviewSession.user_id == uid,
        InterviewSession.status == "completed",
        InterviewSession.completed_at >= thirty_days_ago
    ).order_by(InterviewSession.completed_at.asc()).all()
    
    # Build chart data - date vs score
    performance_chart = []
    for s in sessions_last_month:
        if s.completed_at and s.overall_score is not None:
            performance_chart.append({
                "date": s.completed_at.strftime("%b %d"),
                "score": round(s.overall_score, 1),
                "role": s.job_role
            })
    
    # ── Score Distribution (for pie/bar chart) ────────────────────────────────

    score_distribution = {
        "excellent": 0,  # 90-100
        "good": 0,       # 70-89
        "average": 0,    # 50-69
        "poor": 0        # 0-49
    }
    
    all_completed = InterviewSession.query.filter_by(user_id=uid, status="completed").all()
    for s in all_completed:
        if s.overall_score >= 90:
            score_distribution["excellent"] += 1
        elif s.overall_score >= 70:
            score_distribution["good"] += 1
        elif s.overall_score >= 50:
            score_distribution["average"] += 1
        else:
            score_distribution["poor"] += 1
    
    # ── Interview Type Breakdown ──────────────────────────────────────────────

    type_breakdown = db.session.query(
        InterviewSession.interview_type,
        func.count(InterviewSession.id).label("count"),
        func.avg(InterviewSession.overall_score).label("avg_score")
    ).filter(
        InterviewSession.user_id == uid,
        InterviewSession.status == "completed"
    ).group_by(InterviewSession.interview_type).all()
    
    type_chart = [
        {
            "type": row.interview_type,
            "count": row.count,
            "avg_score": round(float(row.avg_score or 0), 1)
        }
        for row in type_breakdown
    ]
    
    # ── Weekly Streak Calculation ─────────────────────────────────────────────

    streak = calculate_streak(uid)
    
    # ── Skill Improvement Areas ───────────────────────────────────────────────

    # Find categories with lowest average scores
    weak_categories = db.session.query(
        QuestionAnswer.question_category,
        func.avg(QuestionAnswer.ai_score).label("avg_score"),
        func.count(QuestionAnswer.id).label("count")
    ).join(InterviewSession).filter(
        InterviewSession.user_id == uid,
        QuestionAnswer.ai_score != None,
        QuestionAnswer.question_category != None
    ).group_by(QuestionAnswer.question_category).order_by(
        func.avg(QuestionAnswer.ai_score).asc()
    ).limit(5).all()
    
    skill_gaps = [
        {"category": row.question_category, "avg_score": round(float(row.avg_score), 1), "attempts": row.count}
        for row in weak_categories
    ]
    
    return jsonify({
        "summary": {
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "total_questions": total_questions,
            "avg_score": avg_score,
            "best_score": best_score,
            "streak_days": streak,
            "resume_count": resume_count,
        },
        "recent_sessions": [s.to_dict() for s in recent_sessions],
        "performance_chart": performance_chart,
        "score_distribution": score_distribution,
        "type_breakdown": type_chart,
        "skill_gaps": skill_gaps,
    }), 200


@analytics_bp.route("/report/<int:session_id>", methods=["GET"])
@jwt_required()
def get_session_report(session_id):
    """Get detailed report for a specific interview session."""
    user_id = get_jwt_identity()
    
    session = InterviewSession.query.filter_by(id=session_id, user_id=int(user_id)).first()
    if not session:
        return jsonify({"error": "Session not found"}), 404
    
    qa_pairs = QuestionAnswer.query.filter_by(session_id=session_id).order_by(
        QuestionAnswer.question_number
    ).all()
    
    # Calculate category-wise performance
    categories = {}
    for qa in qa_pairs:
        if qa.question_category and qa.ai_score is not None:
            if qa.question_category not in categories:
                categories[qa.question_category] = []
            categories[qa.question_category].append(qa.ai_score)
    
    category_performance = {
        cat: round(sum(scores) / len(scores), 1)
        for cat, scores in categories.items()
    }
    
    return jsonify({
        "session": session.to_dict(),
        "qa_pairs": [qa.to_dict() for qa in qa_pairs],
        "category_performance": category_performance,
        "total_questions": len(qa_pairs),
        "answered_questions": sum(1 for qa in qa_pairs if qa.user_answer),
    }), 200


@analytics_bp.route("/sessions/all", methods=["GET"])
@jwt_required()
def get_all_sessions():
    """Get paginated list of all sessions for the current user."""
    user_id = get_jwt_identity()
    uid = int(user_id)
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    sessions = InterviewSession.query.filter_by(user_id=uid).order_by(
        InterviewSession.started_at.desc()
    ).paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        "sessions": [s.to_dict() for s in sessions.items],
        "total": sessions.total,
        "pages": sessions.pages,
        "current_page": sessions.page,
    }), 200


def calculate_streak(user_id):
    """Calculate user's current daily practice streak."""
    from datetime import date
    
    today = date.today()
    streak = 0
    current_date = today
    
    # Check each day going backwards
    for _ in range(365):  # Check up to 1 year back
        has_session = InterviewSession.query.filter(
            InterviewSession.user_id == user_id,
            func.date(InterviewSession.started_at) == current_date
        ).first()
        
        if has_session:
            streak += 1
            current_date -= timedelta(days=1)
        else:
            if current_date == today:
                # No session today yet - check yesterday
                current_date -= timedelta(days=1)
                continue
            break
    
    return streak
