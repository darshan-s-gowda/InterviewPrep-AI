# 🎯 InterviewPrep AI Agent

> **UN SDG 8 — Decent Work and Economic Growth**
> An AI-powered mock interview platform for students and job seekers, built with React + Flask + OpenRouter.

---

## 📋 Table of Contents
1. [Project Overview](#-project-overview)
2. [Architecture](#-architecture)
3. [Tech Stack](#-tech-stack)
4. [Folder Structure](#-folder-structure)
5. [Features](#-features)
6. [Quick Start (Windows 11)](#-quick-start-windows-11)
7. [API Routes](#-api-routes)
8. [Database Schema](#-database-schema)
9. [Deployment](#-deployment)
10. [Testing](#-testing)
11. [Workflow](#-workflow)
12. [Viva Q&A](#-viva-qa)
13. [Lean Canvas](#-lean-canvas)
14. [Concept Note](#-concept-note)

---

## 🌟 Project Overview

InterviewPrep AI Agent is a full-stack web application that democratizes interview preparation by giving every job seeker access to an AI-powered interview coach. Users can:

- **Practice** mock interviews with AI-generated questions tailored to their job role
- **Get instant feedback** — score, strengths, weaknesses, and model answers powered by OpenRouter
- **Analyze resumes** with AI to improve ATS compatibility and get improvement suggestions
- **Track progress** with beautiful analytics dashboards and downloadable PDF reports
- **Practice in multiple languages** — English, Hindi, and Kannada

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│  React 18 + Vite + Tailwind CSS + Framer Motion + Recharts  │
│  React Router v6 · Axios · jsPDF · react-hot-toast          │
└──────────────────────────┬──────────────────────────────────┘
                           │  HTTPS / REST API (JWT Bearer)
┌──────────────────────────▼──────────────────────────────────┐
│                       API LAYER (Flask)                      │
│  /api/auth  /api/interview  /api/resume  /api/analytics      │
│  Flask-JWT-Extended · Flask-CORS · Werkzeug                  │
└──────────────────────────┬──────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
┌─────────────────┐ ┌──────────────┐ ┌─────────────────┐
│   SQLite DB     │ │  OpenRouter API  │ │   File System   │
│  (SQLAlchemy)   │ │  (AI Layer)  │ │  (PDF Uploads)  │
└─────────────────┘ └──────────────┘ └─────────────────┘
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | React 18 + Vite |
| Styling | Tailwind CSS |
| Routing | React Router v6 |
| HTTP Client | Axios |
| Animations | Framer Motion |
| Charts | Recharts |
| PDF Generation | jsPDF |
| Backend Framework | Flask 3.0 |
| Authentication | Flask-JWT-Extended |
| Database ORM | SQLAlchemy |
| Database | SQLite (dev) / PostgreSQL (prod) |
| AI Engine | OpenRouter |
| PDF Parsing | PyPDF2 + pdfplumber |
| Deployment | Vercel (frontend) + Render (backend) |

---

## 📁 Folder Structure

```
InterviewPrep-AI/
├── frontend/                    # React application
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/            # Login, Register components
│   │   │   ├── common/          # AppLayout, Sidebar, Header
│   │   │   ├── dashboard/       # Dashboard widgets
│   │   │   ├── interview/       # Interview components
│   │   │   └── resume/          # Resume components
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Global auth state
│   │   ├── pages/               # Route page components
│   │   ├── services/
│   │   │   └── api.js           # Axios API layer
│   │   ├── utils/               # Helper functions
│   │   ├── App.jsx              # Routes configuration
│   │   ├── main.jsx             # React entry point
│   │   └── index.css            # Global styles
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── .env.example
│
├── backend/                     # Flask application
│   ├── models/
│   │   └── db.py                # SQLAlchemy models
│   ├── routes/
│   │   ├── auth_routes.py       # /api/auth/*
│   │   ├── interview_routes.py  # /api/interview/*
│   │   ├── resume_routes.py     # /api/resume/*
│   │   └── analytics_routes.py  # /api/analytics/*
│   ├── services/
│   │   └── ai_service.py        # OpenRouter integration
│   ├── utils/                   # Helper utilities
│   ├── uploads/                 # Resume PDF storage (gitignored)
│   ├── app.py                   # Flask app factory
│   ├── requirements.txt
│   └── .env.example
│
├── docs/                        # Documentation
├── .gitignore
└── README.md
```

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 JWT Auth | Secure register/login with bcrypt hashed passwords |
| 🤖 AI Questions | OpenRouter generates role-specific questions by type & difficulty |
| 📊 AI Evaluation | Score + strengths + weaknesses + model answer for each response |
| 📄 Resume AI | PDF upload → text extraction → OpenRouter analysis |
| 📈 Analytics | Charts: performance trend, skill radar, type breakdown |
| 🎤 Speech I/O | Web Speech API for voice answers + TTS for question narration |
| 🌐 Multilingual | English, Hindi (हिंदी), Kannada (ಕನ್ನಡ) |
| 🌙 Dark Mode | System-aware dark/light theme toggle |
| 📥 PDF Reports | Download interview and resume analysis reports |
| 📱 Responsive | Mobile-first, works on all screen sizes |

---

## 🚀 Quick Start (Windows 11)

### Prerequisites
- Python 3.10+ — https://python.org/downloads
- Node.js 18+ — https://nodejs.org
- Git — https://git-scm.com
- OpenRouter API Key — https://openrouter.ai/keys

---

### Step 1 — Clone the Repository

```powershell
git clone https://github.com/darshan-s-gowda/InterviewPrep-AI.git
cd interviewprep-ai
```

---

### Step 2 — Backend Setup

```powershell
# Navigate to backend
cd backend

# Create Python virtual environment
python -m venv venv

# Activate virtual environment (Windows PowerShell)
venv\Scripts\activate

# You should see (venv) in your prompt now

# Install dependencies
pip install -r requirements.txt

# Create your .env file from example
copy .env.example .env
```

**Edit `backend\.env`** and add your OpenRouter API key:
```
OPENROUTER_API_KEY=your-actual-openrouter-api-key-here
OPENROUTER_MODEL=openai/gpt-4o-mini
SECRET_KEY=any-random-string-here
JWT_SECRET_KEY=another-random-string-here
```

```powershell
# Run the backend server
python app.py
```

✅ Backend running at: http://localhost:5000
✅ Test it: http://localhost:5000/api/health

---

### Step 3 — Frontend Setup

Open a **new PowerShell window**:

```powershell
# Navigate to frontend (from project root)
cd InterviewPrep-AI\frontend

# Install Node.js packages
npm install

# Create your .env file
copy .env.example .env

# Run the development server
npm run dev
```

✅ Frontend running at: http://localhost:5173

---

### Step 4 — Open in Browser

Go to: **http://localhost:5173**

1. Click "Get Started Free"
2. Register a new account
3. Start practicing!

---

## 🔌 API Routes

### Authentication — `/api/auth`
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/auth/profile` | ✅ | Get current user |
| PUT | `/api/auth/profile` | ✅ | Update profile |
| POST | `/api/auth/change-password` | ✅ | Change password |

### Interview — `/api/interview`
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/interview/generate-questions` | ✅ | Generate AI questions |
| POST | `/api/interview/start-session` | ✅ | Start mock interview |
| POST | `/api/interview/submit-answer` | ✅ | Submit + evaluate answer |
| POST | `/api/interview/complete-session/:id` | ✅ | Finish session |
| GET | `/api/interview/session/:id` | ✅ | Get session details |
| GET | `/api/interview/sessions` | ✅ | List all sessions |
| GET | `/api/interview/tips` | ✅ | Get personalized tips |

### Resume — `/api/resume`
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/resume/upload` | ✅ | Upload + analyze PDF |
| GET | `/api/resume/list` | ✅ | List uploaded resumes |
| GET | `/api/resume/:id` | ✅ | Get resume details |
| DELETE | `/api/resume/:id` | ✅ | Delete resume |

### Analytics — `/api/analytics`
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/analytics/dashboard` | ✅ | Full dashboard data |
| GET | `/api/analytics/report/:id` | ✅ | Session report |

---

## 🗄 Database Schema

```sql
users
├── id (PK)
├── name
├── email (UNIQUE)
├── password_hash
├── target_role
├── experience_level
├── preferred_language
└── created_at

interview_sessions
├── id (PK)
├── user_id (FK → users)
├── job_role
├── interview_type
├── difficulty
├── language
├── overall_score
├── total_questions
├── status
├── started_at
└── completed_at

question_answers
├── id (PK)
├── session_id (FK → interview_sessions)
├── question_number
├── question_text
├── question_category
├── user_answer
├── ai_score
├── ai_strengths (JSON)
├── ai_weaknesses (JSON)
├── ai_improved_answer
├── ai_feedback
└── time_taken_seconds

resumes
├── id (PK)
├── user_id (FK → users)
├── filename
├── file_path
├── overall_score
├── skills_found (JSON)
├── suggestions (JSON)
├── analysis_summary
└── uploaded_at
```

---

## 🚢 Deployment

### Backend → Render.com

1. Push code to GitHub
2. Go to https://render.com → New Web Service
3. Connect your GitHub repo, select `backend/` as root
4. Settings:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:create_app()`
5. Add Environment Variables:
   - `OPENROUTER_API_KEY` → your key
   - `SECRET_KEY` → random string
   - `JWT_SECRET_KEY` → random string
   - `FRONTEND_URL` → your Vercel URL

### Frontend → Vercel.com

1. Go to https://vercel.com → New Project
2. Import your GitHub repo, set root to `frontend/`
3. Add Environment Variable:
   - `VITE_API_URL` → your Render backend URL + `/api`
4. Deploy!

---

## 🧪 Testing

### Test Backend APIs with PowerShell

```powershell
# Test health check
Invoke-RestMethod -Uri "http://localhost:5000/api/health"

# Register user
$body = '{"name":"Test User","email":"test@test.com","password":"test123"}'
Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/register" -Body $body -ContentType "application/json"

# Login
$loginBody = '{"email":"test@test.com","password":"test123"}'
$response = Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" -Body $loginBody -ContentType "application/json"
$token = $response.access_token
Write-Host "Token: $token"

# Get profile (with auth)
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://localhost:5000/api/auth/profile" -Headers $headers
```

### Test with Postman
1. Import collection from `docs/postman_collection.json`
2. Set `base_url` variable to `http://localhost:5000`
3. Run "Register" → copy token → set as Bearer auth

---

## 🔄 Workflow

```
User Registers/Logs In
        │
        ▼
  Dashboard (stats + tips)
        │
   ┌────┴────┐
   ▼         ▼
Interview  Resume
Setup      Upload
   │         │
   ▼         ▼
OpenRouter  OpenRouter
Generates  Analyzes PDF
Questions  (skills, score,
   │        suggestions)
   ▼
Mock Interview
(Q→Answer→Evaluate)
   │
   ▼
AI Feedback
(score + strengths
+ weaknesses +
model answer)
   │
   ▼
Session Complete
   │
   ▼
Analytics Update
(charts, streak,
skill gaps)
```

---

## 🎓 Viva Q&A

**Q1: What is the main objective of this project?**
A: To democratize interview preparation using AI, aligning with UN SDG 8 (Decent Work and Economic Growth) by helping students and job seekers improve their chances of landing quality employment regardless of their socioeconomic background.

**Q2: How does JWT authentication work in this project?**
A: When a user logs in, the Flask backend generates a JWT (JSON Web Token) signed with a secret key using `flask-jwt-extended`. This token is stored in the browser's `localStorage` and sent as a `Bearer` token in the `Authorization` header with every API request. The backend verifies the token on protected routes using the `@jwt_required()` decorator.

**Q3: How does the OpenRouter integration work?**
A: The backend's `ai_service.py` uses the `openai` Python SDK to call the configured OpenRouter model. We craft detailed prompts that specify the job role, interview type, difficulty, and language. The AI responds with structured JSON that we parse and store in SQLite. For evaluation, we send both the question and the user's answer, and OpenRouter returns a score, strengths, weaknesses, and a model answer.

**Q4: How is the resume analyzed?**
A: Users upload a PDF which is saved to the server's `uploads/` directory. We use `PyPDF2` or `pdfplumber` to extract text from the PDF. This text (up to 3000 characters to avoid token limits) is sent to OpenRouter with a detailed prompt asking for skill detection, ATS issues, improvement suggestions, and an overall score. The analysis is stored in the database.

**Q5: How does the multilingual support work?**
A: The interview configuration allows users to select English, Hindi, or Kannada. This preference is passed to the OpenRouter API prompt as a language instruction (e.g., "Generate questions in Hindi Devanagari script"). The Speech Recognition API also uses the corresponding locale code (`hi-IN`, `kn-IN`, `en-US`) for voice input, and the Web Speech Synthesis API uses the same locale for text-to-speech output.

**Q6: What is the database used and why?**
A: SQLite is used for development because it requires zero configuration and creates a single file (`interviewprep.db`). SQLAlchemy ORM abstracts the database layer, making it easy to switch to PostgreSQL for production deployment on Render without changing any code — just the `DATABASE_URL` environment variable.

**Q7: How are passwords secured?**
A: Passwords are never stored in plain text. We use `werkzeug.security.generate_password_hash()` which applies PBKDF2 with SHA-256 and a random salt. To verify a password, we use `check_password_hash()` which safely compares the stored hash with the provided password.

**Q8: How does the analytics dashboard work?**
A: The `/api/analytics/dashboard` endpoint queries the database using SQLAlchemy aggregate functions (`func.avg`, `func.count`, `func.max`) to calculate statistics like average score, total sessions, streak days, and skill gaps. This data is returned as JSON and rendered using Recharts (LineChart, BarChart, RadarChart, PieChart) on the frontend.

**Q9: What is the application factory pattern used in Flask?**
A: The `create_app()` function in `app.py` is an application factory — it creates and configures a Flask app instance instead of using a global `app` variable. This makes the application more modular, easier to test (you can create multiple instances with different configs), and follows Flask best practices.

**Q10: How would you scale this application for production?**
A: For production: (1) Switch SQLite to PostgreSQL on Render, (2) Add Redis for caching frequent AI responses, (3) Use Celery for async AI processing so API calls don't block, (4) Store uploads in AWS S3 instead of local filesystem, (5) Add rate limiting with Flask-Limiter, (6) Add monitoring with Sentry.

---

## 🎨 Lean Canvas

```
┌─────────────────────────────────────────────────────────────┐
│                   LEAN CANVAS                               │
│              InterviewPrep AI Agent                         │
├─────────────┬─────────────────┬─────────────┬──────────────┤
│  PROBLEM    │   SOLUTION      │   UNIQUE    │   CUSTOMER   │
│             │                 │   VALUE     │   SEGMENTS   │
│ • Students  │ • AI mock       │   PROP      │              │
│   lack      │   interviews    │             │ • CS/IT      │
│   interview │ • Instant       │  "Practice  │   students   │
│   practice  │   AI feedback   │  smarter,   │ • Fresh      │
│   resources │ • Resume AI     │  not harder"│   graduates  │
│ • No        │   analyzer      │  with AI    │ • Career     │
│   affordable│ • Multilingual  │  coaching   │   switchers  │
│   coaching  │   support       │  for all"   │ • Job seekers│
├─────────────┼─────────────────┼─────────────┼──────────────┤
│  EXISTING   │   CHANNELS      │   REVENUE   │   COST       │
│ ALTERNATIVES│                 │   STREAMS   │  STRUCTURE   │
│             │ • College       │             │              │
│ • Mock      │   placements    │ • Freemium  │ • OpenRouter API │
│   interviews│ • LinkedIn      │ • Premium   │   calls      │
│   with peers│ • WhatsApp      │   plan      │ • Server     │
│ • YouTube   │   groups        │ • College   │   hosting    │
│   videos    │ • GitHub        │   licensing │ • Domain     │
│ • Expensive │                 │             │              │
│   coaching  │                 │             │              │
├─────────────┴─────────────────┴─────────────┴──────────────┤
│  KEY METRICS: Sessions/day · Avg score improvement ·       │
│              User retention · Resume uploads                │
└─────────────────────────────────────────────────────────────┘
```

---

## 📄 Concept Note

### Project Title
**InterviewPrep AI Agent** — An AI-Powered Interview Preparation Platform

### SDG Alignment
**UN Sustainable Development Goal 8: Decent Work and Economic Growth**
Target 8.6: "By 2020, substantially reduce the proportion of youth not in employment, education or training."

### Problem Statement
In India, over 65% of engineering graduates are considered "unemployable" not because they lack technical knowledge, but because they lack interview skills, communication abilities, and exposure to professional interview scenarios. Quality interview coaching costs ₹5,000–₹50,000 per session, making it inaccessible to most students.

### Our Solution
InterviewPrep AI Agent uses OpenRouter to provide every student with a personalized AI interview coach available 24/7. The platform simulates real interviews, evaluates responses with detailed feedback, and helps students continuously improve.

### Technology Innovation
- **OpenRouter Prompt Engineering**: Custom prompts designed to generate realistic, role-specific questions and provide structured evaluation with actionable feedback
- **Multilingual AI**: Supports English, Hindi, and Kannada to remove language barriers
- **Web Speech API**: Browser-native speech recognition and synthesis for a natural interview experience
- **Real-time Analytics**: SQLAlchemy-powered performance tracking with visual charts

### Target Beneficiaries
- 1.5 million engineering graduates in India annually
- Tier-2 and Tier-3 college students with limited placement resources
- Career switchers and job seekers in rural/semi-urban areas

### Impact Metrics
- Reduce interview preparation time by 60%
- Improve interview success rate by 40% (measured by user-reported outcomes)
- Democratize access to quality interview coaching

### Scalability
The platform is designed for cloud deployment (Vercel + Render) with horizontal scalability. A college licensing model can extend the platform to entire institutions at minimal cost.

---

*Built with ❤️ for UN SDG 8 — Decent Work and Economic Growth*


## Verification and deployment notes

From `backend`, run `python -m unittest discover -s tests` with the virtual environment active.
The tests use temporary storage and simulated OpenRouter responses. From `frontend`, run
`npm ci`, `npm run lint` and `npm run build`.

OpenRouter may charge for inference. The configured model receives interview content
and up to 3,000 characters of extracted resume text for analysis. If question generation
fails, the app uses English practice prompts. Scoring and resume analysis require an
available model and a valid key. Failed evaluations can be retried.

For production, configure persistent PostgreSQL using a `postgresql://` DATABASE_URL,
set independent random SECRET_KEY and JWT_SECRET_KEY values and set FRONTEND_URL to
the exact browser origin. Use a persistent private UPLOAD_FOLDER for retained PDFs.
Set VITE_API_URL to the backend URL including /api before building the frontend.
Keep all provider keys on the server. Local blank secrets regenerate on restart.
