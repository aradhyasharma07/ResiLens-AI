import os
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock

import fitz
import pytest
from bson import ObjectId
from fastapi.testclient import TestClient

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ["MONGO_URI"] = ""
os.environ["OPENROUTER_API_KEY"] = ""
os.environ.setdefault("JWT_SECRET_KEY", "test-only-super-secret-jwt-key-32bytes")
os.environ.setdefault("FIREBASE_PROJECT_ID", "resilens-ai-test-project")

import main  # noqa: E402
from report_service import (  # noqa: E402
    format_weight_percent,
    generate_analysis_pdf,
    sanitize_report_filename,
)
from tests.test_phase2_security_and_auth import (  # noqa: E402
    FakeCollection,
    FakeGridFS,
    FakeMongoClient,
)


@pytest.fixture()
def phase5_env(monkeypatch):
    fake_users = FakeCollection()
    fake_analyses = FakeCollection()
    fake_fs = FakeGridFS()
    fake_mongo = FakeMongoClient()

    monkeypatch.setattr(main, "users_collection", fake_users)
    monkeypatch.setattr(main, "collection", fake_analyses)
    monkeypatch.setattr(main, "fs", fake_fs)
    monkeypatch.setattr(main, "mongo_client", fake_mongo)
    monkeypatch.setattr(main, "client_ai", None)
    main.rate_limiter.reset()

    return TestClient(main.app), fake_analyses


def _signup(client: TestClient, email: str) -> tuple[str, str]:
    res = client.post(
        "/signup",
        json={"name": "Report Reviewer", "email": email, "password": "StrongPassword123"},
    ).json()
    return res["access_token"], res["user"]["id"]


def test_weight_formatting_and_filename_sanitization():
    assert format_weight_percent(0.625) == "62.5%"
    assert format_weight_percent(0.375) == "37.5%"
    assert format_weight_percent(0.0) == "0%"
    assert format_weight_percent(0.5) == "50%"

    assert sanitize_report_filename("../../secret/Jane Doe Resume (Final)!.pdf") == (
        "ResiLens_Analysis_Jane_Doe_Resume_Final.pdf"
    )
    assert sanitize_report_filename(None) == "ResiLens_Analysis_Resume.pdf"


def test_pdf_report_security_ownership_and_headers(phase5_env):
    client, fake_analyses = phase5_env
    token_a, user_a = _signup(client, "owner_a@example.com")
    token_b, _user_b = _signup(client, "other_b@example.com")

    record_id = fake_analyses.insert_one(
        {
            "userId": user_a,
            "fileName": "../../unsafe path/Alex & Rivera Resume.pdf",
            "result": "Shortlisted",
            "modelPrediction": "Shortlisted",
            "modelProbability": 74.2,
            "overallScore": 67.0,
            "skillsMatch": 90.0,
            "textualSimilarity": 28.7,
            "experienceFit": None,
            "matchedSkills": [
                "Python", "FastAPI", "PostgreSQL", "Docker", "AWS", "Git",
                "Pytest", "Linux", "REST API", "SQL", "Redis", "CI/CD",
            ],
            "missingSkills": ["Kubernetes", "Terraform", "GraphQL"],
            "scoreBreakdown": {
                "weights": {
                    "skillsMatch": 0.625,
                    "textualSimilarity": 0.375,
                    "experienceFit": 0.0,
                },
                "experienceEvidence": "Job description does not state a numeric years-of-experience requirement.",
            },
            "feedback": "## Strengths & Evidence\n- Strong Python & FastAPI backend delivery.\n\n| Skill | Status |\n| --- | --- |\n| Python | Matched |\n| Kubernetes | Missing |",
            "feedbackSource": "ai",
            "feedbackModel": "z-ai/glm-5.4",
            "jobDescription": "Backend Engineer with Python, FastAPI, PostgreSQL & Kubernetes.",
            "time": "16 Dec 2026, 03:45 PM",
            "analysisMode": "deep",
        }
    ).inserted_id

    # Legacy record without userId
    legacy_unowned_id = fake_analyses.insert_one(
        {"fileName": "legacy_unowned.pdf", "result": "Rejected", "confidence": 40}
    ).inserted_id

    # Unauthenticated rejected
    assert client.get(f"/analyses/{record_id}/report").status_code == 401

    # Cross-user rejected
    assert (
        client.get(
            f"/analyses/{record_id}/report",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code
        == 404
    )

    # Legacy unowned rejected
    assert (
        client.get(
            f"/analyses/{legacy_unowned_id}/report",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 404
    )

    # Invalid & missing IDs
    assert (
        client.get(
            "/analyses/not-an-object-id/report",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 400
    )
    assert (
        client.get(
            f"/analyses/{ObjectId()}/report",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 404
    )

    # Valid owner request -> PDF bytes, headers, and extracted content checks
    res = client.get(
        f"/analyses/{record_id}/report",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert 'filename="ResiLens_Analysis_Alex_Rivera_Resume.pdf"' in res.headers["content-disposition"]
    assert "no-store" in res.headers.get("cache-control", "")
    assert "private" in res.headers.get("cache-control", "")
    assert res.headers.get("pragma") == "no-cache"
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.content.startswith(b"%PDF-")

    for protected_path in ("/history", "/stats", "/me"):
        p_res = client.get(protected_path, headers={"Authorization": f"Bearer {token_a}"})
        assert p_res.status_code == 200
        assert "no-store" in p_res.headers.get("cache-control", "")

    with fitz.open(stream=res.content, filetype="pdf") as pdf_doc:
        full_text = "\n".join(page.get_text() for page in pdf_doc)
        assert "ResiLens" in full_text
        assert "62.5%" in full_text
        assert "37.5%" in full_text
        assert "12 Matched" in full_text
        assert "3 Missing" in full_text
        assert "15 Detected JD Skills" in full_text
        assert "AI-Generated (z-ai/glm-5.4)" in full_text
        assert "Legacy ML Classifier" in full_text
        assert "Unavailable" in full_text


def test_multipage_and_legacy_pdf_generation():
    long_feedback = "\n\n".join(
        [
            f"### Evaluation Section {i}\n- Detailed point about candidate capabilities & architecture ({i}) with <safe> XML escaping."
            for i in range(1, 22)
        ]
    )
    long_jd = "\n".join([f"Requirement {i}: Experience with distributed backend services and testing." for i in range(1, 30)])

    pdf_bytes, fname = generate_analysis_pdf(
        {
            "fileName": "Long_Candidate_CV.pdf",
            "overallScore": 74.5,
            "skillsMatch": 85.0,
            "textualSimilarity": 42.0,
            "experienceFit": 100.0,
            "matchedSkills": ["Python", "FastAPI", "Docker"],
            "missingSkills": ["Kubernetes"],
            "scoreBreakdown": {
                "weights": {"skillsMatch": 0.5, "textualSimilarity": 0.3, "experienceFit": 0.2},
                "experienceEvidence": "Resume evidences ~4 years against 3+ years required.",
            },
            "feedback": long_feedback,
            "feedbackSource": "fallback",
            "jobDescription": long_jd,
            "time": "16 Dec 2026, 04:00 PM",
            "analysisMode": "deep",
            "modelPrediction": "Shortlisted",
            "modelProbability": 68.0,
            "isLegacyRecord": False,
        }
    )
    assert fname == "ResiLens_Analysis_Long_Candidate_CV.pdf"
    with fitz.open(stream=pdf_bytes, filetype="pdf") as pdf_doc:
        assert len(pdf_doc) >= 2
        p1_text = pdf_doc[0].get_text()
        p2_text = pdf_doc[1].get_text()
        assert "Page 1 of" in p1_text
        assert "Page 2 of" in p2_text
        assert "Deterministic Fallback (AI Unavailable)" in p1_text

    # Legacy record PDF renders cleanly without inventing JD scores
    legacy_bytes, _ = generate_analysis_pdf(
        {
            "fileName": "Old_Record.pdf",
            "isLegacyRecord": True,
            "overallScore": None,
            "skillsMatch": 78,
            "textualSimilarity": None,
            "experienceFit": 70,
            "matchedSkills": [],
            "missingSkills": [],
            "feedback": "Legacy evaluation text.",
            "jobDescription": "Old JD text.",
            "modelPrediction": "Shortlisted",
            "modelProbability": 78,
            "time": "01 Dec 2026",
        }
    )
    with fitz.open(stream=legacy_bytes, filetype="pdf") as legacy_doc:
        txt = "\n".join(p.get_text() for p in legacy_doc)
        assert "Legacy Record" in txt
        assert "N/A" in txt


def test_chat_factual_consistency_metrics_and_correction(phase5_env, monkeypatch):
    client, fake_analyses = phase5_env
    token, user_id = _signup(client, "chat_metrics@example.com")

    analysis_id = fake_analyses.insert_one(
        {
            "userId": user_id,
            "fileName": "metrics_check.pdf",
            "result": "Shortlisted",
            "modelPrediction": "Shortlisted",
            "modelProbability": 70.0,
            "overallScore": 67.0,
            "skillsMatch": 90.0,
            "textualSimilarity": 28.7,
            "experienceFit": None,
            "matchedSkills": [f"Skill{i}" for i in range(1, 13)],
            "missingSkills": ["Gap1", "Gap2", "Gap3"],
            "scoreBreakdown": {
                "weights": {"skillsMatch": 0.625, "textualSimilarity": 0.375, "experienceFit": 0.0},
                "experienceEvidence": "No years stated in JD.",
            },
            "feedback": "Feedback.",
            "feedbackSource": "ai",
            "jobDescription": "JD text",
            "preview": "Resume text",
            "analysisMode": "standard",
        }
    ).inserted_id

    # Simulate an AI reply that misstates "12 out of 16 skills" instead of 12 of 15
    fake_ai = MagicMock()
    fake_ai.chat.completions.create.return_value = SimpleNamespace(
        model="z-ai/glm-5.4",
        choices=[
            SimpleNamespace(
                finish_reason="stop",
                message=SimpleNamespace(content="The candidate matched 12 out of 16 skills."),
            )
        ],
    )
    monkeypatch.setattr(main, "client_ai", fake_ai)

    chat_res = client.post(
        "/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={"message": "How many skills matched?", "analysisId": str(analysis_id)},
    )
    assert chat_res.status_code == 200
    body = chat_res.json()
    assert body["authoritativeMetrics"]["matchedSkillCount"] == 12
    assert body["authoritativeMetrics"]["missingSkillCount"] == 3
    assert body["authoritativeMetrics"]["totalDetectedJdSkills"] == 15
    assert body["authoritativeMetrics"]["effectiveWeights"] == {
        "skillsMatch": "62.5%",
        "textualSimilarity": "37.5%",
        "experienceFit": "0%",
    }
    assert "12 of 15" in body["reply"]
