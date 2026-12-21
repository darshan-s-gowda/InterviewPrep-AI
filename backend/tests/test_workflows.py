import io
import os
import tempfile
import unittest
from unittest.mock import patch

from app import create_app


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        with patch.dict(os.environ, DATABASE_URL="sqlite://", UPLOAD_FOLDER=folder.name):
            app = create_app()
        app.testing = True
        self.client = app.test_client()
        self.folder = folder.name
        self.headers = self.register("one")
        ai = patch("services.ai_service.ask_ai", return_value='[{"question":"Describe a challenge"}]')
        self.ai = ai.start()
        self.addCleanup(ai.stop)

    def register(self, name):
        credentials = dict(name=name, email=name+"@example.com", password="test-password")
        result = self.client.post("/api/auth/register", json=credentials)
        self.assertEqual(result.status_code, 201)
        return {"Authorization": "Bearer " + result.json["access_token"]}

    def post(self, path, **data):
        return self.client.post("/api/interview/"+path, headers=self.headers, json=data)

    def start(self):
        result = self.post("start-session", num_questions=1)
        self.assertEqual(result.status_code, 201)
        sid = result.json["session_id"]
        session = self.client.get(f"/api/interview/session/{sid}", headers=self.headers)
        return dict(session_id=sid, question_id=session.json["qa_pairs"][0]["id"], answer="My answer")

    def test_report_and_completion(self):
        data = self.start()
        self.ai.return_value = '{"score":82,"feedback":"Clear"}'
        self.assertEqual(self.post("submit-answer", **data).status_code, 200)
        sid = data["session_id"]
        for _ in range(2):
            self.assertEqual(self.post(f"complete-session/{sid}").json["overall_score"], 82)
        self.assertEqual(self.post("submit-answer", **data).status_code, 409)
        report = f"/api/analytics/report/{sid}"
        self.assertEqual(self.client.get(report, headers=self.register("two")).status_code, 404)
        self.assertEqual(self.client.get(report, headers=self.headers).json["answered_questions"], 1)
        dashboard = self.client.get("/api/analytics/dashboard", headers=self.headers)
        self.assertEqual(dashboard.json["summary"]["avg_score"], 82)

    def test_failed_scoring_and_retry(self):
        self.assertEqual(self.post("start-session", num_questions=0).status_code, 400)
        data = self.start()
        for invalid in ["{}", "invalid", '{"score":101,"feedback":"Invalid"}',
                        '{"score":50}', '{"score":true,"feedback":"Invalid"}']:
            self.ai.return_value = invalid
            self.assertEqual(self.post("submit-answer", **data).status_code, 503)
        self.assertEqual(self.post("complete-session/1").status_code, 400)
        self.ai.return_value = '{"score":0,"feedback":"Unrelated to question"}'
        self.assertEqual(self.post("submit-answer", **data).json["evaluation"]["score"], 0)

    def test_formatted_feedback(self):
        data = self.start()
        self.ai.return_value = (
            '```JSON\n{"score":"83/100","feedback":"Clear example",'
            '"strengths":"Specific","weaknesses":null}\n```'
        )
        ev = self.post("submit-answer", **data).json["evaluation"]
        self.assertEqual(ev["score"], 83)
        self.assertEqual(ev["strengths"], ["Specific"])
        self.assertEqual(ev["weaknesses"], [])

    @patch("routes.resume_routes.extract_text_from_pdf", return_value="experience " * 10)
    def test_resume(self, extract):
        def upload():
            return self.client.post("/api/resume/upload", headers=self.headers,
                                    data={"file": (io.BytesIO(b"sample"), "resume.pdf")})
        self.ai.return_value = "{}"
        self.assertEqual(upload().status_code, 503)
        self.assertEqual(os.listdir(self.folder), [])
        self.ai.return_value = '{"overall_score":74}'
        result = upload()
        self.assertEqual(result.status_code, 201)
        self.assertEqual(result.json["analysis"]["overall_score"], 74)
        path = "/api/resume/" + str(result.json["resume_id"])
        self.assertEqual(self.client.delete(path, headers=self.headers).status_code, 200)
        self.assertEqual(os.listdir(self.folder), [])
