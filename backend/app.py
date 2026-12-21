"""
InterviewPrep AI Agent - Main Flask Application
UN SDG 8: Decent Work and Economic Growth
"""

from flask import Flask, abort, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from datetime import timedelta
import os
import secrets
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Import database instance
from models.db import db

# Import route blueprints
from routes.auth_routes import auth_bp
from routes.interview_routes import interview_bp
from routes.resume_routes import resume_bp
from routes.analytics_routes import analytics_bp


def create_app():
    """
    Application factory pattern - creates and configures Flask app.
    This pattern makes it easy to create multiple instances for testing.
    """
    app = Flask(__name__)

    # ─── Configuration ─────────────────────────────────────────────────────────

    # Secret key for session management (change in production!)
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY") or secrets.token_hex(32)

    # SQLite database configuration
    # Creates 'interviewprep.db' file in the backend directory
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL", "sqlite:///interviewprep.db"
    )
    if app.config["SQLALCHEMY_DATABASE_URI"].startswith("postgres://"):
        app.config["SQLALCHEMY_DATABASE_URI"] = app.config["SQLALCHEMY_DATABASE_URI"].replace(
            "postgres://", "postgresql://", 1
        )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False  # Disable overhead tracking

    # JWT (JSON Web Token) configuration for authentication
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY") or secrets.token_hex(32)
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)  # Token valid for 24h

    # File upload configuration for resume PDFs
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # Max 16MB upload size
    app.config["UPLOAD_FOLDER"] = os.getenv("UPLOAD_FOLDER") or os.path.join(app.root_path, "uploads")

    # Create uploads directory if it doesn't exist
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # ─── Initialize Extensions ──────────────────────────────────────────────────

    # Initialize database with app
    db.init_app(app)

    # Initialize JWT manager
    jwt = JWTManager(app)

    # Initialize CORS - allows frontend (React) to call backend APIs
    CORS(
        app,
        origins=[
            "http://localhost:5173",  # Vite dev server
            "http://localhost:3000",  # Alternative dev port
            os.getenv("FRONTEND_URL", ""),  # Production frontend URL
        ],
        supports_credentials=True,
    )

    # ─── Register Blueprints (Route Groups) ─────────────────────────────────────

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(interview_bp, url_prefix="/api/interview")
    app.register_blueprint(resume_bp, url_prefix="/api/resume")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")

    # ─── Create Database Tables ──────────────────────────────────────────────────

    with app.app_context():
        db.create_all()
        print("✅ Database tables created successfully!")

    # ─── Health Check Route ──────────────────────────────────────────────────────

    @app.route("/api/health")
    def health_check():
        """Simple endpoint to verify the API is running."""
        return {"status": "healthy", "revision": os.getenv("RENDER_GIT_COMMIT", "")[:12], "message": "InterviewPrep AI API is running! 🚀"}

    # The container serves the Vite build and API on the same origin.
    dist = os.getenv("FRONTEND_DIST")
    if dist:
        @app.get("/")
        @app.get("/<path:path>")
        def frontend(path=""):
            if path == "api" or path.startswith("api/"):
                abort(404)
            if path.startswith("assets/") or "." in path.rsplit("/", 1)[-1]:
                return send_from_directory(dist, path)
            return send_from_directory(dist, "index.html", max_age=0)

    return app


# Run the app when this file is executed directly
if __name__ == "__main__":
    app = create_app()
    port = int(os.getenv("PORT", 5000))
    debug_mode = os.getenv("FLASK_DEBUG", "False") == "True"
    print(f"🚀 Starting InterviewPrep AI Backend on port {port}...")
    app.run(host="127.0.0.1", port=port, debug=debug_mode)
