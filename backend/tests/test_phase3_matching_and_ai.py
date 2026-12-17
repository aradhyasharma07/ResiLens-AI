import io
import os
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock

import httpx
import pytest
from docx import Document
from fastapi.testclient import TestClient
from openai import APITimeoutError

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ["MONGO_URI"] = ""
os.environ["OPENROUTER_API_KEY"] = ""
os.environ.setdefault("JWT_SECRET_KEY", "test-only-super-secret-jwt-key-32bytes")

import main  # noqa: E402
from matcher import (  # noqa: E402
    compute_textual_similarity,
    evaluate_resume_against_jd,
    extract_skills,
    redact_pii_for_ai,
)
from tests.test_phase2_security_and_auth import (  # noqa: E402
    FakeCollection,
    FakeGridFS,
    FakeMongoClient,
)


@pytest.fixture()
def phase3_client(monkeypatch):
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

    return TestClient(main.app)


PYTHON_RESUME = """
Alex Rivera
Email: alex.rivera@example.com | Phone: (555) 234-5678
Experience:
Senior Backend Engineer (2020 - 2024) — 4+ years building REST APIs with Python, FastAPI, PostgreSQL, Docker, and AWS.
Skills: Python, FastAPI, PostgreSQL, Docker, AWS, Git, Pytest, Linux.
Education: B.S. in Computer Science.
Projects: Built a high-throughput resume screening API.
"""

JAVA_RESUME = """
Samira Patel
Experience:
Backend Developer (2022 - 2024) — 2 years building enterprise services in Java, Spring Boot, MySQL, and Kubernetes.
Skills: Java, Spring Boot, MySQL, Kubernetes, Git, CI/CD.
Education: B.Tech in Information Technology.
Projects: Order processing microservice.
"""

PYTHON_JD = """
We are hiring a Backend Engineer with 3+ years of experience.
Required: Python, FastAPI, PostgreSQL, Docker, REST API.
Preferred: AWS, Pytest.
"""

FRONTEND_JD = """
Looking for a Frontend Engineer with 3+ years of experience.
Required: React, TypeScript, Next.js, Tailwind CSS, Jest.
"""


def test_relevant_vs_irrelevant_and_different_jds():
    py_on_py = evaluate_resume_against_jd(PYTHON_RESUME, PYTHON_JD)
    java_on_py = evaluate_resume_against_jd(JAVA_RESUME, PYTHON_JD)
    py_on_fe = evaluate_resume_against_jd(PYTHON_RESUME, FRONTEND_JD)

    assert py_on_py["overallScore"] is not None
    assert java_on_py["overallScore"] is not None
    assert py_on_fe["overallScore"] is not None

    assert py_on_py["overallScore"] > java_on_py["overallScore"]
    assert py_on_py["overallScore"] != py_on_fe["overallScore"]
    assert py_on_py["overallScore"] > py_on_fe["overallScore"]
    assert 0 <= py_on_py["overallScore"] <= 100
    assert 0 <= py_on_fe["overallScore"] <= 100

    assert "Python" in py_on_py["matchedSkills"]
    assert "FastAPI" in py_on_py["matchedSkills"]
    assert py_on_py["missingSkills"] == []
    assert "React" in py_on_fe["missingSkills"]


def test_skill_boundaries_and_aliases():
    js_only = extract_skills("Built web apps using JavaScript, React Native, C++, and k8s. Let us go to production.")
    assert "JavaScript" in js_only
    assert "Java" not in js_only
    assert "React Native" in js_only
    assert "React" not in js_only
    assert "C++" in js_only
    assert "C" not in js_only
    assert "Kubernetes" in js_only
    assert "Go" not in js_only

    go_and_c = extract_skills("Systems programming in C/C++ and Go with PostgreSQL and Node.js.")
    assert "C" in go_and_c
    assert "C++" in go_and_c
    assert "Go" in go_and_c
    assert "PostgreSQL" in go_and_c
    assert "Node.js" in go_and_c


def test_missing_experience_and_weight_redistribution():
    jd_no_exp = "Looking for Python, FastAPI, and Docker."
    res_no_exp = "Skills: Python, FastAPI, Docker. Built projects."

    result = evaluate_resume_against_jd(res_no_exp, jd_no_exp)
    assert result["experienceFit"] is None
    assert result["scoreBreakdown"]["weights"]["experienceFit"] == 0.0
    assert pytest.approx(
        result["scoreBreakdown"]["weights"]["skillsMatch"]
        + result["scoreBreakdown"]["weights"]["textualSimilarity"],
        abs=1e-3,
    ) == 1.0
    assert result["overallScore"] is not None
    assert 0 <= result["overallScore"] <= 100


def test_empty_vocabulary_does_not_crash():
    assert compute_textual_similarity("the and or is", "to for of in") is None
    assert compute_textual_similarity("", "") is None
    res = evaluate_resume_against_jd("the and or is at by", "to for of in on")
    assert res["skillsMatch"] is None
    assert res["textualSimilarity"] is None
    assert res["experienceFit"] is None
    assert res["overallScore"] is None


def test_model_probability_not_inflated():
    pred, prob = main.predict_resume_ml(PYTHON_RESUME)
    vec = main.vectorizer.transform([PYTHON_RESUME])
    raw_prob = round(float(main.ml_model.predict_proba(vec)[0][1]) * 100, 1)
    assert prob == raw_prob
    assert pred in ("Shortlisted", "Rejected")


def test_docx_table_extraction_and_student_resume_validation():
    doc = Document()
    doc.add_paragraph("Taylor Brooks — Computer Science Student")
    table = doc.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Skills"
    table.cell(0, 1).text = "Python, React, SQL, Docker"
    table.cell(1, 0).text = "Experience"
    table.cell(1, 1).text = "Software Engineering Intern (2024 - 2024), built REST API projects"
    buf = io.BytesIO()
    doc.save(buf)

    extracted = main.extract_text_from_docx(buf.getvalue())
    assert "Python, React, SQL, Docker" in extracted
    assert "Software Engineering Intern" in extracted

    student_resume = (
        "Jordan Lee\nEducation: B.S. Computer Science, Semester 7, Data Structures, Operating Systems\n"
        "Experience: Software Engineering Internship\nSkills: Python, React, Git, SQL\n"
        "Projects: Built a full-stack web app.\nEmail: jordan@example.com\n"
    )
    assert main.validate_resume_structure(student_resume) is True


def test_pii_redaction_and_openrouter_fallback_with_modes(phase3_client, monkeypatch):
    redacted = redact_pii_for_ai("Contact me at user@test.com or 555-123-4567 or https://github.com/user")
    assert "user@test.com" not in redacted
    assert "555-123-4567" not in redacted
    assert "https://github.com/user" not in redacted

    token = phase3_client.post(
        "/signup",
        json={"name": "Recruiter", "email": "recruiter@example.com", "password": "Password123"},
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # OpenRouter unavailable -> deterministic fallback works for both standard and deep
    std_res = phase3_client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD, "analysis_mode": "standard"},
    )
    assert std_res.status_code == 200
    std_body = std_res.json()
    assert std_body["overallScore"] is not None
    assert std_body["feedbackSource"] == "fallback"
    assert "Python" in std_body["matchedSkills"]
    assert "Areas for Human Review" not in std_body["feedback"]

    deep_res = phase3_client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD, "analysis_mode": "deep"},
    )
    assert deep_res.status_code == 200
    assert deep_res.json()["feedbackSource"] == "fallback"
    assert "Areas for Human Review" in deep_res.json()["feedback"]

    # Mocked OpenRouter verifies reasoning budget, max_tokens, and source tagging
    captured_calls: list[dict] = []

    def fake_create(**kwargs):
        captured_calls.append(kwargs)
        return SimpleNamespace(
            model="z-ai/glm-5.4",
            choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content="Mocked AI feedback."))],
        )

    fake_ai = MagicMock()
    fake_ai.chat.completions.create.side_effect = fake_create
    monkeypatch.setattr(main, "client_ai", fake_ai)

    ai_std = phase3_client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD, "analysis_mode": "standard"},
    )
    ai_deep = phase3_client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD, "analysis_mode": "deep"},
    )
    assert ai_std.json()["feedbackSource"] == "ai"
    assert ai_deep.json()["feedbackSource"] == "ai"
    assert [c["max_tokens"] for c in captured_calls] == [1000, 1800]
    assert all(c["extra_body"] == {"reasoning": {"effort": "low"}} for c in captured_calls)


def test_chatbot_context_ownership_protection(phase3_client, monkeypatch):
    token_a = phase3_client.post(
        "/signup",
        json={"name": "User A", "email": "chata@example.com", "password": "Password123"},
    ).json()["access_token"]
    token_b = phase3_client.post(
        "/signup",
        json={"name": "User B", "email": "chatb@example.com", "password": "Password123"},
    ).json()["access_token"]

    analysis_a = phase3_client.post(
        "/analyze",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD},
    ).json()

    fake_ai = MagicMock()
    fake_ai.chat.completions.create.return_value = SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content="Candidate matches Python and FastAPI."))]
    )
    monkeypatch.setattr(main, "client_ai", fake_ai)

    # User B cannot use User A's analysisId in /chat
    forbidden_chat = phase3_client.post(
        "/chat",
        headers={"Authorization": f"Bearer {token_b}"},
        json={"message": "Summarize this candidate", "analysisId": analysis_a["_id"]},
    )
    assert forbidden_chat.status_code == 404

    # User A can use own analysisId in /chat
    ok_chat = phase3_client.post(
        "/chat",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "message": "What skills matched?",
            "history": [{"role": "user", "content": "Hi"}],
            "analysisId": analysis_a["_id"],
        },
    )
    assert ok_chat.status_code == 200
    assert ok_chat.json()["aiGenerated"] is True
    assert "Python" in ok_chat.json()["reply"]


def test_openrouter_empty_reasoning_content_and_timeout_handling(phase3_client, monkeypatch):
    token = phase3_client.post(
        "/signup",
        json={"name": "Error Tester", "email": "errtest@example.com", "password": "Password123"},
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Case 1: client_ai is None -> /chat returns 503 with friendly message
    monkeypatch.setattr(main, "client_ai", None)
    unconfigured_chat = phase3_client.post(
        "/chat",
        headers=headers,
        json={"message": "Hello"},
    )
    assert unconfigured_chat.status_code == 503
    assert "not configured" in unconfigured_chat.json()["detail"].lower()

    # Case 2: Reasoning model spends all tokens on reasoning and returns content=None
    empty_ai = MagicMock()
    empty_ai.chat.completions.create.return_value = SimpleNamespace(
        model="z-ai/glm-5.4",
        choices=[SimpleNamespace(finish_reason="length", message=SimpleNamespace(content=None))],
    )
    monkeypatch.setattr(main, "client_ai", empty_ai)
    empty_chat = phase3_client.post(
        "/chat",
        headers=headers,
        json={"message": "Summarize gaps"},
    )
    assert empty_chat.status_code == 502
    assert "empty" not in empty_chat.json()["detail"].lower() or "could not produce" in empty_chat.json()["detail"].lower()

    # Deterministic analysis still succeeds with clear fallback tag
    analyze_res = phase3_client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", PYTHON_RESUME.encode("utf-8"), "text/plain")},
        data={"job_description": PYTHON_JD, "analysis_mode": "deep"},
    )
    assert analyze_res.status_code == 200
    assert analyze_res.json()["feedbackSource"] == "fallback"
    assert analyze_res.json()["overallScore"] is not None

    # Case 3: Timeout -> /chat returns 504 cleanly
    timeout_ai = MagicMock()
    timeout_ai.chat.completions.create.side_effect = APITimeoutError(
        request=httpx.Request("POST", "https://openrouter.ai/api/v1/chat/completions")
    )
    monkeypatch.setattr(main, "client_ai", timeout_ai)
    timeout_chat = phase3_client.post(
        "/chat",
        headers=headers,
        json={"message": "Summarize gaps"},
    )
    assert timeout_chat.status_code == 504
    assert "timed out" in timeout_chat.json()["detail"].lower()
