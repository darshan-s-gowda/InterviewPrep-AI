import os
import json
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

MODEL_NAME = os.getenv("OPENROUTER_MODEL") or "openai/gpt-4o-mini"


def score(value):
    if type(value) not in (int, float) or not 0 <= value <= 100:
        raise ValueError("Invalid score")
    return float(value)


def ask_ai(prompt: str) -> str:
    key = os.getenv("OPENROUTER_API_KEY")
    if not key:
        raise ValueError("Missing OpenRouter key")
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=key,
                    timeout=23, max_retries=0)
    response = client.chat.completions.create(
        model=MODEL_NAME,
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.7,
        max_tokens=2000
    )

    return response.choices[0].message.content.strip()


def generate_interview_questions(
    job_role: str,
    interview_type: str,
    difficulty: str,
    language: str,
    num_questions: int = 5
) -> list:

    lang_instructions = {
        "hindi": "Generate questions in Hindi.",
        "kannada": "Generate questions in Kannada.",
        "english": "Generate questions in English."
    }

    lang_instruction = lang_instructions.get(language, "Generate in English.")

    prompt = f"""
You are an expert interview coach.

Generate exactly {num_questions} {difficulty} {interview_type} interview questions for a {job_role} role.

{lang_instruction}

Return ONLY valid JSON in this format:

[
  {{
    "question": "Question here",
    "category": "Category",
    "expected_keywords": ["a", "b", "c"]
  }}
]
"""

    try:
        text = ask_ai(prompt)

        if text.startswith("```json"):
            text = text[7:]

        if text.startswith("```"):
            text = text[3:]

        if text.endswith("```"):
            text = text[:-3]

        questions = json.loads(text.strip())
        if not isinstance(questions, list) or len(questions) != num_questions:
            raise ValueError("Invalid question count")
        for item in questions:
            if not isinstance(item["question"], str) or not item["question"].strip():
                raise ValueError("Empty question")
            if not isinstance(item.get("category"), str):
                item["category"] = "General"
        return questions

    except Exception as e:
        print("Question generation error:", type(e).__name__)
        return get_fallback_questions(
            job_role,
            interview_type,
            num_questions
        )


def evaluate_answer(
    question: str,
    answer: str,
    job_role: str,
    language: str = "english"
) -> dict:

    prompt = f"""
You are an expert interview evaluator for a {job_role} position.

QUESTION:
{question}

CANDIDATE'S ANSWER:
{answer}

Write feedback in {language}. Evaluate the answer thoroughly on a 0-100 scale. Consider depth, accuracy, clarity, and relevance for a {job_role} role.

Return ONLY valid JSON (no markdown, no extra text):

{{
  "score": 75,
  "strengths": ["Clearly explained the concept", "Good use of examples"],
  "weaknesses": ["Could improve depth on X", "Missing mention of Y"],
  "improved_answer": "A well-structured model answer here...",
  "feedback": "Overall concise assessment in 1-2 sentences.",
  "key_points_missed": ["Important concept 1", "Important concept 2"]
}}
"""

    try:
        text = ask_ai(prompt)

        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]

        elif "```" in text:
            text = text.split("```")[1].split("```")[0]

        result = json.loads(text.strip())

        return {
            "score": score(result["score"]),
            "strengths": result.get("strengths", []),
            "weaknesses": result.get("weaknesses", []),
            "improved_answer": result.get("improved_answer", ""),
            "feedback": result.get("feedback", ""),
            "key_points_missed": result.get("key_points_missed", [])
        }

    except Exception as e:
        print("Answer evaluation error:", type(e).__name__)

        return None


def analyze_resume(
    resume_text: str,
    target_role: str = None
) -> dict:

    role_context = (
        f"for a {target_role} role"
        if target_role
        else "for general jobs"
    )

    prompt = f"""
You are an ATS resume expert.

Analyze this resume {role_context}.

RESUME:
{resume_text[:3000]}

Return ONLY valid JSON:

{{
  "overall_score": 80,
  "job_match_score": 75,
  "summary": "Strong resume overall",
  "skills_found": ["Python", "React"],
  "missing_skills": ["Docker"],
  "suggestions": [
    "Add more projects",
    "Improve formatting"
  ],
  "strengths": [
    "Good technical skills"
  ],
  "ats_issues": [
    "Missing keywords"
  ],
  "experience_years": 2,
  "education_level": "Bachelor's",
  "sections_found": [
    "Education",
    "Projects"
  ],
  "sections_missing": [
    "Summary"
  ]
}}
"""

    try:
        text = ask_ai(prompt)

        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]

        elif "```" in text:
            text = text.split("```")[1].split("```")[0]

        analysis = json.loads(text.strip())
        analysis["overall_score"] = score(analysis["overall_score"])
        if analysis.get("job_match_score") is not None:
            analysis["job_match_score"] = score(analysis["job_match_score"])
        return analysis

    except Exception as e:
        print("Resume analysis error:", type(e).__name__)

        return None


def generate_personalized_tips(user_data: dict) -> list:

    prompt = f"""
Generate 5 interview preparation tips.

Target role:
{user_data.get('target_role', 'Software Engineer')}

Weak areas:
{', '.join(user_data.get('weak_areas', []))}

Return ONLY JSON array.
"""

    try:
        text = ask_ai(prompt)

        if "```" in text:
            text = text.split("```")[1].split("```")[0]

        if text.startswith("json"):
            text = text[4:]

        return json.loads(text.strip())

    except Exception as e:
        print("Tips generation error:", type(e).__name__)

        return [
            "Practice mock interviews.",
            "Improve communication skills.",
            "Prepare STAR answers.",
            "Review technical concepts.",
            "Research companies before interviews."
        ]


def get_fallback_questions(
    job_role: str,
    interview_type: str,
    num_questions: int
) -> list:

    fallback = {
        "technical": [
            {
                "question": f"Explain a difficult technical problem you solved as a {job_role}.",
                "category": "Problem Solving",
                "expected_keywords": [
                    "solution",
                    "approach",
                    "impact"
                ]
            },
            {
                "question": "How do you debug production issues?",
                "category": "Debugging",
                "expected_keywords": [
                    "logs",
                    "testing",
                    "fix"
                ]
            }
        ],

        "behavioral": [
            {
                "question": "Tell me about a conflict in your team.",
                "category": "Teamwork",
                "expected_keywords": [
                    "communication",
                    "resolution"
                ]
            }
        ],

        "hr": [
            {
                "question": "Tell me about yourself.",
                "category": "Introduction",
                "expected_keywords": [
                    "skills",
                    "experience"
                ]
            }
        ]
    }

    questions = fallback.get(
        interview_type,
        fallback["technical"]
    )

    for topic in [
        "a project you are proud of", "a decision you made with limited information",
        "how you prioritize competing deadlines", "a mistake and what you learned",
        "a skill you recently developed", "how you measure success",
        "a time you gave difficult feedback", "a process you improved",
        "how you would approach your first month"
    ]:
        questions.append({"question": f"As a {job_role}, describe {topic}.",
                          "category": "Practice", "expected_keywords": []})
    return questions[:num_questions]