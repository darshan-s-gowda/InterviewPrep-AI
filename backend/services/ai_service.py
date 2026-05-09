"""
AI Service Layer - Handles all Gemini API interactions
This module contains all prompt engineering and AI logic
"""

import os
import json
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Configure Gemini API with your API key
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Use Gemini 1.5 Flash - fast and efficient model
MODEL_NAME = "gemini-1.5-flash"


def get_gemini_model():
    """Get configured Gemini model instance."""
    return genai.GenerativeModel(MODEL_NAME)


def generate_interview_questions(job_role: str, interview_type: str, difficulty: str, language: str, num_questions: int = 5) -> list:
    """
    Generate tailored interview questions using Gemini AI.
    
    Args:
        job_role: Target job role (e.g., "Software Engineer")
        interview_type: Type of interview (technical/behavioral/hr)
        difficulty: Question difficulty (easy/medium/hard)
        language: Response language (english/hindi/kannada)
        num_questions: Number of questions to generate
    
    Returns:
        List of question dictionaries with text and category
    """
    
    # Language instruction mapping
    lang_instructions = {
        "hindi": "Generate questions in Hindi (Devanagari script). Use simple, clear Hindi.",
        "kannada": "Generate questions in Kannada script. Use standard Kannada.",
        "english": "Generate questions in clear, professional English."
    }
    lang_instruction = lang_instructions.get(language, lang_instructions["english"])

    # Craft a detailed prompt for high-quality question generation
    prompt = f"""
You are an expert interview coach and HR professional with 15+ years of experience.

Generate exactly {num_questions} {difficulty} difficulty {interview_type} interview questions for a {job_role} position.

Language instruction: {lang_instruction}

Requirements:
- Questions should be realistic and commonly asked in actual interviews
- Mix different question categories (algorithms, system design, leadership, problem-solving, etc.)
- Each question should be specific to the {job_role} role
- Questions should progressively challenge the candidate

IMPORTANT: Return ONLY a valid JSON array in this exact format, no extra text:
[
  {{
    "question": "Question text here",
    "category": "Category name here",
    "expected_keywords": ["keyword1", "keyword2", "keyword3"]
  }}
]

Interview type guidelines:
- technical: Focus on coding, algorithms, data structures, system design
- behavioral: Focus on STAR method questions about past experiences
- hr: Focus on salary, career goals, culture fit, motivation
"""

    try:
        model = get_gemini_model()
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean up response - remove markdown code blocks if present
        if text.startswith("```json"):
            text = text[7:]
        if text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]
        
        questions = json.loads(text.strip())
        return questions
        
    except json.JSONDecodeError:
        # Fallback: return default questions if JSON parsing fails
        return get_fallback_questions(job_role, interview_type, num_questions)
    except Exception as e:
        print(f"Gemini API error: {e}")
        return get_fallback_questions(job_role, interview_type, num_questions)


def evaluate_answer(question: str, answer: str, job_role: str, language: str = "english") -> dict:
    """
    Evaluate a candidate's answer using Gemini AI.
    Provides detailed feedback with score, strengths, weaknesses, and improved answer.
    
    Args:
        question: The interview question asked
        answer: The candidate's answer
        job_role: Target job role for context
        language: Response language
    
    Returns:
        Dictionary with score, strengths, weaknesses, improved_answer, feedback
    """
    
    lang_instructions = {
        "hindi": "Provide ALL feedback in Hindi (Devanagari script).",
        "kannada": "Provide ALL feedback in Kannada script.",
        "english": "Provide feedback in clear, professional English."
    }
    lang_instruction = lang_instructions.get(language, lang_instructions["english"])

    prompt = f"""
You are an expert interview evaluator and career coach.

Evaluate this interview answer for a {job_role} position:

QUESTION: {question}

CANDIDATE'S ANSWER: {answer if answer else "No answer provided"}

Language: {lang_instruction}

Evaluate the answer on these criteria:
1. Relevance and completeness (Does it answer the question?)
2. Technical accuracy (for technical questions)
3. Structure and clarity (Is it well-organized?)
4. Specific examples (Does it use concrete examples?)
5. Communication quality

IMPORTANT: Return ONLY valid JSON in this exact format:
{{
  "score": <number 0-100>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "improved_answer": "A comprehensive, well-structured model answer that demonstrates best practices...",
  "feedback": "Overall constructive feedback paragraph",
  "key_points_missed": ["point1", "point2"]
}}

Scoring guide:
- 90-100: Exceptional answer with specific examples and technical depth
- 70-89: Good answer with minor gaps
- 50-69: Average answer, lacks depth or specifics  
- 30-49: Below average, significant gaps
- 0-29: Poor or irrelevant answer
"""

    try:
        model = get_gemini_model()
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean markdown formatting
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1].split("```")[0]
        
        result = json.loads(text.strip())
        
        # Ensure all expected fields are present
        return {
            "score": float(result.get("score", 50)),
            "strengths": result.get("strengths", ["Answer provided"]),
            "weaknesses": result.get("weaknesses", ["Could be more detailed"]),
            "improved_answer": result.get("improved_answer", ""),
            "feedback": result.get("feedback", "Thank you for your answer."),
            "key_points_missed": result.get("key_points_missed", [])
        }
        
    except Exception as e:
        print(f"Answer evaluation error: {e}")
        # Return a default evaluation if AI fails
        return {
            "score": 50.0,
            "strengths": ["Answer was provided", "Attempted to address the question"],
            "weaknesses": ["Could not fully evaluate - please try again"],
            "improved_answer": "AI evaluation temporarily unavailable. Please try again.",
            "feedback": "Thank you for your answer. AI evaluation is temporarily unavailable.",
            "key_points_missed": []
        }


def analyze_resume(resume_text: str, target_role: str = None) -> dict:
    """
    Analyze a resume using Gemini AI and provide detailed feedback.
    
    Args:
        resume_text: Extracted text from the PDF resume
        target_role: Optional target job role to match against
    
    Returns:
        Dictionary with score, skills, suggestions, and analysis
    """
    
    role_context = f"for a {target_role} position" if target_role else "for general job applications"

    prompt = f"""
You are an expert resume reviewer and career counselor with expertise in ATS (Applicant Tracking Systems) and hiring practices.

Analyze the following resume {role_context}:

RESUME CONTENT:
{resume_text[:3000]}  # Limit to avoid token overflow

Provide a comprehensive analysis. Return ONLY valid JSON in this exact format:
{{
  "overall_score": <number 0-100>,
  "job_match_score": <number 0-100 if role provided, else null>,
  "summary": "2-3 sentence overall assessment",
  "skills_found": ["skill1", "skill2", "skill3", ...],
  "missing_skills": ["skill1", "skill2", ...],
  "suggestions": [
    "Specific improvement suggestion 1",
    "Specific improvement suggestion 2",
    "Specific improvement suggestion 3",
    "Specific improvement suggestion 4",
    "Specific improvement suggestion 5"
  ],
  "strengths": ["Resume strength 1", "Resume strength 2"],
  "ats_issues": ["ATS issue 1", "ATS issue 2"],
  "experience_years": <estimated years of experience as number>,
  "education_level": "highest education level found",
  "sections_found": ["Education", "Experience", "Skills", ...],
  "sections_missing": ["Summary", "Certifications", ...]
}}

Scoring criteria:
- 90-100: Excellent, ATS-optimized, quantified achievements, strong skills section
- 70-89: Good resume with minor improvements needed
- 50-69: Average, lacks quantification and ATS optimization
- Below 50: Needs significant improvement
"""

    try:
        model = get_gemini_model()
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1].split("```")[0]
        
        result = json.loads(text.strip())
        return result
        
    except Exception as e:
        print(f"Resume analysis error: {e}")
        return {
            "overall_score": 60,
            "job_match_score": None,
            "summary": "Resume analysis is temporarily unavailable. Please try again.",
            "skills_found": [],
            "missing_skills": [],
            "suggestions": ["Please try re-uploading your resume for analysis."],
            "strengths": [],
            "ats_issues": [],
            "experience_years": 0,
            "education_level": "Unknown",
            "sections_found": [],
            "sections_missing": []
        }


def generate_personalized_tips(user_data: dict) -> list:
    """
    Generate personalized interview tips based on user's performance history.
    
    Args:
        user_data: Dictionary containing user's past scores, weak areas, job role
    
    Returns:
        List of personalized tip strings
    """
    
    prompt = f"""
Based on this job seeker's profile and performance:
- Target Role: {user_data.get('target_role', 'Software Engineer')}
- Average Score: {user_data.get('avg_score', 60)}%
- Weak Areas: {', '.join(user_data.get('weak_areas', ['communication', 'technical depth']))}
- Experience Level: {user_data.get('experience_level', 'beginner')}

Generate 5 highly specific, actionable interview preparation tips.
Return ONLY a JSON array of strings:
["Tip 1 text", "Tip 2 text", "Tip 3 text", "Tip 4 text", "Tip 5 text"]
"""

    try:
        model = get_gemini_model()
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        if "```" in text:
            text = text.split("```")[1].split("```")[0]
            if text.startswith("json"):
                text = text[4:]
        
        tips = json.loads(text.strip())
        return tips if isinstance(tips, list) else []
        
    except Exception as e:
        print(f"Tips generation error: {e}")
        return [
            "Practice the STAR method (Situation, Task, Action, Result) for behavioral questions.",
            "Research the company thoroughly before your interview.",
            "Prepare 2-3 questions to ask the interviewer at the end.",
            "Practice coding problems on LeetCode for technical roles.",
            "Record yourself answering questions to improve your communication style."
        ]


def get_fallback_questions(job_role: str, interview_type: str, num_questions: int) -> list:
    """
    Fallback questions when AI is unavailable.
    Returns generic but relevant questions.
    """
    fallback = {
        "technical": [
            {"question": f"Explain the most challenging technical problem you solved as a {job_role}.", "category": "Problem Solving", "expected_keywords": ["solution", "approach", "impact"]},
            {"question": "What is your preferred programming paradigm and why?", "category": "Technical Knowledge", "expected_keywords": ["OOP", "functional", "reason"]},
            {"question": "How do you ensure code quality in your projects?", "category": "Best Practices", "expected_keywords": ["testing", "review", "documentation"]},
            {"question": "Describe your experience with version control systems.", "category": "Tools", "expected_keywords": ["git", "branches", "merge"]},
            {"question": "How do you approach debugging a production issue?", "category": "Problem Solving", "expected_keywords": ["logs", "systematic", "rollback"]},
        ],
        "behavioral": [
            {"question": "Tell me about a time you had to meet a tight deadline.", "category": "Time Management", "expected_keywords": ["prioritize", "communicate", "deliver"]},
            {"question": "Describe a situation where you had a conflict with a team member.", "category": "Teamwork", "expected_keywords": ["conflict", "resolution", "outcome"]},
            {"question": "Give an example of when you showed leadership.", "category": "Leadership", "expected_keywords": ["initiative", "team", "result"]},
            {"question": "Tell me about a failure and what you learned from it.", "category": "Self-awareness", "expected_keywords": ["lesson", "improvement", "growth"]},
            {"question": "Describe a time you went above and beyond for a customer.", "category": "Customer Focus", "expected_keywords": ["customer", "solution", "satisfaction"]},
        ],
        "hr": [
            {"question": "Tell me about yourself and your career journey.", "category": "Introduction", "expected_keywords": ["experience", "skills", "goals"]},
            {"question": "Why are you interested in this company?", "category": "Motivation", "expected_keywords": ["values", "growth", "culture"]},
            {"question": "Where do you see yourself in 5 years?", "category": "Career Goals", "expected_keywords": ["growth", "skills", "contribution"]},
            {"question": "What are your salary expectations?", "category": "Compensation", "expected_keywords": ["research", "range", "negotiable"]},
            {"question": "Why are you leaving your current position?", "category": "Motivation", "expected_keywords": ["growth", "challenge", "opportunity"]},
        ]
    }
    
    questions = fallback.get(interview_type, fallback["technical"])
    return questions[:num_questions]
