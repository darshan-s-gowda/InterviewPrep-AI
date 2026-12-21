# InterviewPrep AI

**[Open the live demo](https://interviewprep-ai-d27m.onrender.com/)** | [API health](https://interviewprep-ai-d27m.onrender.com/api/health)

The first visit after a period of inactivity may take a minute while Render starts the service.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/darshan-s-gowda/InterviewPrep-AI)

Practice a job interview in English, Hindi, or Kannada. Choose a role, answer questions by voice or text, and review a suggested answer alongside your own. The app saves scored responses so you can revisit feedback and track progress across sessions.

[Quick start](#quick-start) / [First interview](#first-interview) / [Configuration](#configuration) / [API](#api) / [Testing](#testing) / [Deployment](#deployment) / [Project notes](#project-notes)

## What you can do

| Task | Options |
| --- | --- |
| Set up a mock interview | Choose a preset or custom role, technical, behavioral or HR questions, three difficulty levels, and 3, 5, 7 or 10 questions. |
| Practice speaking | Listen to a question or dictate an answer in a supported browser. You can also type. |
| Review a session | See scores out of 100, strengths, areas to improve and suggested answers. Download a PDF report. |
| Track progress | Compare scores over time, review performance by category and check your practice streak. |
| Check a resume | Upload a text-based PDF and optionally specify a target role to review skills, gaps and suggested changes. |

## Quick start

Use Git, Python 3.11 and Node.js 22 with npm. The commands below use Windows PowerShell. For AI evaluation, create an [OpenRouter API key](https://openrouter.ai/keys). Model requests may incur charges.

### 1. Install the backend

```powershell
git clone https://github.com/darshan-s-gowda/InterviewPrep-AI.git
Set-Location InterviewPrep-AI
Set-Location backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Open `backend/.env` in an editor. Set `OPENROUTER_API_KEY` to your key and keep the default model or select one available to your account. Keep the key on the backend and out of Git.

```dotenv
OPENROUTER_API_KEY=replace_with_your_key
OPENROUTER_MODEL=openai/gpt-4o-mini
```

### 2. Start the API

In the same terminal, run the Flask server. It creates the local SQLite tables on startup.

```powershell
.\venv\Scripts\python.exe app.py
```

Leave this terminal running. Open [the health endpoint](http://127.0.0.1:5000/api/health) and look for `"status": "healthy"`. This checks Flask only. It does not make an AI request.

### 3. Start the frontend

Open a second terminal at the repository root.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) and register an account. Leave `VITE_API_URL` unset for local development. Vite forwards `/api` requests to `http://127.0.0.1:5000`.

**macOS and Linux** use `python3 -m venv venv`, `venv/bin/python` in place of `.\venv\Scripts\python.exe`, and `cp -n .env.example .env` inside `backend`. The npm commands are the same.

## First interview

1. Choose **Backend Developer**, **Technical**, **Easy**, **English** and **3 questions** for a short practice session.
2. Submit an answer. Compare the feedback and suggested answer with what you wrote. Refreshing the session restores submitted evaluations. Unsaved drafts can be lost.
3. Finish after at least one answer has been scored. The session score averages scored answers only. Skipped questions do not count as zero.
4. Open **View Session Report** to review each response and download the PDF. Completed sessions are read-only.

**If the AI service is unavailable**, the app can still show built-in English practice questions. Answer scoring and resume analysis require a working model. A failed evaluation leaves the answer unscored so you can retry. Check the backend key, model and account credits if the problem persists.

### Resume privacy

Use a PDF with selectable text. The server limits the entire upload request to 16 MiB and requires at least 50 extracted characters. Image-only scans need text recognition before upload.

The backend sends up to the first 3,000 characters of extracted resume text to the model through OpenRouter. Interview evaluation also sends the question, role and submitted answer. Remove sensitive details before uploading or answering. Local development retains successful uploads. The Render blueprint removes the PDF after text extraction, and analysis results are saved in the database.

## Configuration

See the [backend example](backend/.env.example) and [frontend example](frontend/.env.example). Restart the affected process after changing local settings.

| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Server-side credential for question generation, evaluation, resume analysis and tips. |
| `OPENROUTER_MODEL` | Model identifier. Defaults to `openai/gpt-4o-mini`. |
| `SECRET_KEY`, `JWT_SECRET_KEY` | Use separate, stable random secrets in production. Blank values generate new secrets on startup and can invalidate existing logins. |
| `DATABASE_URL` | Defaults to `sqlite:///interviewprep.db` under `backend/instance/`. Set a PostgreSQL URL for a hosted database. |
| `UPLOAD_FOLDER` | Directory for resume PDFs. Defaults to `backend/uploads/`. |
| `FRONTEND_URL` | Allowed frontend origin, including scheme and port, without a path. |
| `PORT`, `FLASK_DEBUG` | Local API port and debug switch. The example enables debugging for development. |
| `VITE_API_URL` | Frontend build setting. For separate hosting, use the backend URL ending in `/api`. |

## Architecture

The React 18 frontend uses Vite, Tailwind CSS, React Router, Recharts and jsPDF. Axios sends requests to Flask. SQLAlchemy stores users, interview sessions, individual answers and resume analyses. The Flask service calls OpenRouter through the OpenAI Python SDK.

```mermaid
flowchart LR
    UI[React browser app] -->|HTTP /api| API[Flask API]
    API --> DB[(SQLite or PostgreSQL)]
    API --> Files[Private PDF storage]
    API --> AI[OpenRouter]
```

| Code | Responsibility |
| --- | --- |
| [Frontend pages](frontend/src/pages) | Interview setup, practice, reports, resume analysis and dashboard |
| [API client](frontend/src/services/api.js) | Request URLs, timeouts and bearer tokens |
| [Flask application](backend/app.py) | Configuration, authentication extensions and route registration |
| [Database models](backend/models/db.py) | Tables, relationships and JSON serialization |
| [AI service](backend/services/ai_service.py) | Prompts, response parsing, score checks and fallback questions |

## API

All paths below start with `/api`. Health, registration and login are public. For other requests, send `Authorization: Bearer <access_token>` using the token returned by registration or login.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| [Account](backend/routes/auth_routes.py) | `POST /auth/register`, `POST /auth/login`, `GET /auth/profile`, `PUT /auth/profile`, `POST /auth/change-password` |
| [Practice](backend/routes/interview_routes.py) | `POST /interview/generate-questions`, `POST /interview/start-session`, `POST /interview/submit-answer`, `POST /interview/complete-session/{id}` |
| Interview history | `GET /interview/session/{id}`, `GET /interview/sessions`, `GET /interview/tips` |
| [Resumes](backend/routes/resume_routes.py) | `POST /resume/upload`, `GET /resume/list`, `GET /resume/{id}`, `DELETE /resume/{id}` |
| [Analytics](backend/routes/analytics_routes.py) | `GET /analytics/dashboard`, `GET /analytics/report/{id}`, `GET /analytics/sessions/all` |

To submit an answer through the API, start a session and fetch `/interview/session/{id}`. Use the corresponding `qa_pairs` entry's `id` as `question_id`. Send JSON with `session_id`, `question_id`, `answer` and optional `time_taken_seconds`. Resume uploads use multipart form fields `file` and optional `target_role`.

## Testing

Run these checks from the repository root after installing both sets of dependencies.

```powershell
Push-Location backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location

Push-Location frontend
npm run lint
npm run build
Pop-Location
```

The [workflow tests](backend/tests/test_workflows.py) use an in-memory database, temporary uploads and simulated AI responses. They cover session completion, report access, scoring failures, retries and resume deletion. The resume test simulates PDF text extraction. To verify live inference, actual PDFs and browser speech support, run a short interview and upload a sample PDF with no personal information.

## Deployment

The [Render blueprint](render.yaml) runs the React build and Flask API together using the [Dockerfile](Dockerfile). No separate frontend host is required.

1. [Deploy this repository on Render](https://render.com/deploy?repo=https://github.com/darshan-s-gowda/InterviewPrep-AI). Connect GitHub if prompted.
2. Confirm both the web service and PostgreSQL database show the Free plan. Set OPENROUTER_API_KEY in Render using a dedicated key. The blueprint selects [OpenRouter's free model router](https://openrouter.ai/openrouter/free). Availability and rate limits vary.
3. Apply the blueprint. Once the service is live, open its assigned URL and check /api/health, registration, a scored answer and a report refresh.

**Demo lifetime** - [Render's free tier](https://render.com/docs/free) sleeps after inactivity. The free database expires after 30 days. Export data before expiry or switch DATABASE_URL to a persistent database. Local data is never copied into the image. Uploaded PDFs are discarded after extraction on Render. The database retains analysis results.

For separate hosting, [vercel.json](frontend/vercel.json) supports deploying the frontend directory. Set VITE_API_URL to the API origin followed by /api before building, and set FRONTEND_URL on Flask to the exact frontend origin.

## Project notes

### Concept and SDG alignment

InterviewPrep AI supports **UN Sustainable Development Goal 8, Decent Work and Economic Growth**. Its aim is to give students, recent graduates and career changers a way to rehearse interviews when a coach or practice partner is unavailable. AI scores are practice feedback and cannot predict a hiring decision.

### Design questions for a project presentation

- **Why use a Flask application factory?** The same setup can create a local application and a separate test application with isolated storage.
- **How does authentication work?** Werkzeug hashes passwords. Flask issues a signed JWT valid for 24 hours. The frontend stores the token in local storage and attaches it to API requests.
- **How does multilingual practice work?** The selected language guides the model prompts and browser speech locale. Voice availability depends on browser and device support.
- **How is progress calculated?** The analytics routes aggregate saved sessions and scores. Recharts displays trends, score distributions and categories where more practice may help.

### Lean canvas

| Area | Project hypothesis |
| --- | --- |
| Users and problem | Students and job seekers need repeated practice and specific feedback between interviews. |
| Alternatives | Peer interviews, recorded tutorials and individual coaching. |
| Distribution | College placement teams, student communities and GitHub. |
| Costs and potential funding | Model usage, hosting and storage could be funded through institutional licensing or optional paid plans. |
| Measures to track | Completed sessions, return visits and changes in scores across comparable sessions. |
