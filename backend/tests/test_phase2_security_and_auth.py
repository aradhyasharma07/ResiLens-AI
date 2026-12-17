import io
import os
import sys
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import patch

import fitz
import jwt
import pytest
from bson import ObjectId
from docx import Document
from fastapi.testclient import TestClient

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ["MONGO_URI"] = ""
os.environ["OPENROUTER_API_KEY"] = ""
os.environ.setdefault("JWT_SECRET_KEY", "test-only-super-secret-jwt-key-32bytes")
os.environ.setdefault("FIREBASE_PROJECT_ID", "resilens-ai-test-project")

import main  # noqa: E402


class FakeCursor:
    def __init__(self, docs: list[dict[str, Any]]):
        self._docs = list(docs)

    def sort(self, field: str, direction: int):
        reverse = direction < 0
        self._docs.sort(key=lambda d: d.get(field), reverse=reverse)
        return self

    def limit(self, n: int):
        self._docs = self._docs[:n]
        return self

    def __iter__(self):
        return iter(self._docs)


class FakeInsertResult:
    def __init__(self, inserted_id: ObjectId):
        self.inserted_id = inserted_id


class FakeCollection:
    def __init__(self):
        self.docs: list[dict[str, Any]] = []

    def create_index(self, *_args, **_kwargs):
        return "idx"

    def find_one(self, query: dict[str, Any]):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return dict(doc)
        return None

    def find(self, query: dict[str, Any] | None = None):
        query = query or {}
        matched = [
            dict(doc)
            for doc in self.docs
            if all(doc.get(k) == v for k, v in query.items())
        ]
        return FakeCursor(matched)

    def insert_one(self, doc: dict[str, Any]):
        stored = dict(doc)
        if "_id" not in stored:
            stored["_id"] = ObjectId()
        self.docs.append(stored)
        return FakeInsertResult(stored["_id"])

    def update_one(self, query: dict[str, Any], update: dict[str, Any]):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                if "$set" in update:
                    doc.update(update["$set"])
                return

    def delete_one(self, query: dict[str, Any]):
        for idx, doc in enumerate(self.docs):
            if all(doc.get(k) == v for k, v in query.items()):
                self.docs.pop(idx)
                return


class FakeGridOut:
    def __init__(self, data: bytes, content_type: str):
        self._data = data
        self.contentType = content_type

    def read(self) -> bytes:
        return self._data


class FakeGridFS:
    def __init__(self):
        self.files: dict[ObjectId, tuple[bytes, str]] = {}

    def put(self, data: bytes, **kwargs) -> ObjectId:
        fid = ObjectId()
        self.files[fid] = (data, kwargs.get("contentType", "application/octet-stream"))
        return fid

    def get(self, fid: ObjectId) -> FakeGridOut:
        if fid not in self.files:
            raise FileNotFoundError("Not found")
        data, ctype = self.files[fid]
        return FakeGridOut(data, ctype)

    def delete(self, fid: ObjectId) -> None:
        self.files.pop(fid, None)


class FakeAdmin:
    def command(self, name: str):
        if name == "ping":
            return {"ok": 1}
        return {}


class FakeMongoClient:
    def __init__(self):
        self.admin = FakeAdmin()


@pytest.fixture()
def test_env(monkeypatch):
    fake_users = FakeCollection()
    fake_analyses = FakeCollection()
    fake_fs = FakeGridFS()
    fake_mongo = FakeMongoClient()

    monkeypatch.setattr(main, "users_collection", fake_users)
    monkeypatch.setattr(main, "collection", fake_analyses)
    monkeypatch.setattr(main, "fs", fake_fs)
    monkeypatch.setattr(main, "mongo_client", fake_mongo)
    monkeypatch.setattr(
        main,
        "get_ai_feedback",
        lambda *_args, **_kwargs: {
            "text": "Synthetic AI feedback.",
            "source": "ai",
            "model": "mock-model",
        },
    )
    main.rate_limiter.reset()

    client = TestClient(main.app)
    return client, fake_users, fake_analyses, fake_fs


def _make_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    return doc.tobytes()


def _make_docx_bytes(text: str) -> bytes:
    doc = Document()
    doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


SAMPLE_RESUME_TEXT = (
    "Jane Doe\nEmail: jane@example.com\nPhone: 555-0100\n"
    "Experience: Software Engineer with 4 years of Python, FastAPI, React, and SQL experience.\n"
    "Education: B.S. Computer Science\n"
    "Skills: Python, JavaScript, React, Docker, MongoDB\n"
    "Projects: Built scalable web APIs and ML pipelines.\n"
)


def _signup_user(client: TestClient, name: str, email: str, password: str = "StrongPass123"):
    return client.post(
        "/signup",
        json={"name": name, "email": email, "password": password},
    )


def test_health_endpoint(test_env):
    client, _, _, _ = test_env
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert body["ml_model"] == "loaded"


def test_email_signup_login_and_me(test_env):
    client, _, _, _ = test_env
    signup_res = _signup_user(client, "Alice Recruiter", "Alice@Example.com")
    assert signup_res.status_code == 201
    signup_data = signup_res.json()
    assert signup_data["access_token"]
    assert signup_data["user"]["email"] == "alice@example.com"
    assert "password" not in signup_data["user"]

    dup_res = _signup_user(client, "Alice Duplicate", "alice@example.com")
    assert dup_res.status_code == 409

    bad_pw = client.post("/login", json={"email": "alice@example.com", "password": "wrong"})
    assert bad_pw.status_code == 401

    login_res = client.post("/login", json={"email": "ALICE@example.com", "password": "StrongPass123"})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    me_res = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alice@example.com"


def test_jwt_validation_and_protected_routes(test_env):
    client, _, _, _ = test_env
    protected_calls = [
        ("GET", "/me"),
        ("GET", "/history"),
        ("GET", "/stats"),
        ("POST", "/chat"),
    ]
    for method, path in protected_calls:
        res = client.request(method, path)
        assert res.status_code == 401

    invalid_res = client.get("/me", headers={"Authorization": "Bearer not-a-valid-jwt"})
    assert invalid_res.status_code == 401

    expired_token = jwt.encode(
        {
            "sub": str(ObjectId()),
            "email": "expired@example.com",
            "iat": int((datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()),
            "exp": int((datetime.now(timezone.utc) - timedelta(hours=1)).timestamp()),
        },
        os.environ["JWT_SECRET_KEY"],
        algorithm="HS256",
    )
    expired_res = client.get("/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert expired_res.status_code == 401


def test_user_isolation_legacy_records_and_path_traversal(test_env):
    client, _, fake_analyses, _ = test_env

    # Insert a legacy record without userId
    legacy_id = fake_analyses.insert_one(
        {
            "fileName": "legacy.pdf",
            "result": "Shortlisted",
            "confidence": 85,
            "skillsMatch": 90,
            "experienceFit": 80,
            "preview": "Legacy resume",
        }
    ).inserted_id

    token_a = _signup_user(client, "User A", "a@example.com").json()["access_token"]
    token_b = _signup_user(client, "User B", "b@example.com").json()["access_token"]

    pdf_bytes = _make_pdf_bytes(SAMPLE_RESUME_TEXT)
    analyze_a = client.post(
        "/analyze",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("resume_a.pdf", pdf_bytes, "application/pdf")},
        data={"job_description": "Python FastAPI engineer"},
    )
    assert analyze_a.status_code == 200
    analysis_a_id = analyze_a.json()["_id"]

    # User B cannot see User A's record or legacy record
    hist_b = client.get("/history", headers={"Authorization": f"Bearer {token_b}"}).json()
    assert hist_b == []

    # User B cannot open or delete User A's resume
    assert (
        client.get(
            f"/analyses/{analysis_a_id}/resume",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/analyses/{analysis_a_id}",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code
        == 404
    )

    # Legacy record cannot be accessed by anyone
    assert (
        client.get(
            f"/analyses/{legacy_id}/resume",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/analyses/{legacy_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 404
    )

    # Legacy /open-resume endpoint is removed and path traversal IDs are rejected
    assert client.get("/open-resume?path=.env").status_code == 404
    assert (
        client.get(
            "/analyses/..%2F.env/resume",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        in (400, 404)
    )

    # User A can open own resume and see user-specific stats
    own_pdf = client.get(
        f"/analyses/{analysis_a_id}/resume",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert own_pdf.status_code == 200
    assert own_pdf.content.startswith(b"%PDF-")

    stats_a = client.get("/stats", headers={"Authorization": f"Bearer {token_a}"}).json()
    stats_b = client.get("/stats", headers={"Authorization": f"Bearer {token_b}"}).json()
    assert stats_a["totalAnalyses"] == 1
    assert stats_b["totalAnalyses"] == 0


def test_google_login_verification_and_account_linking_safety(test_env):
    client, _, _, _ = test_env

    # Invalid Firebase Google token rejected
    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token", side_effect=ValueError("bad token")
    ):
        bad_res = client.post(
            "/google-login", json={"idToken": "invalid-firebase-id-token-value"}
        )
        assert bad_res.status_code == 401

    # Valid mocked Firebase Google token creates user and returns app JWT
    mocked_claims = {
        "aud": "resilens-ai-test-project",
        "iss": "https://securetoken.google.com/resilens-ai-test-project",
        "uid": "firebase-uid-123",
        "email": "guser@example.com",
        "email_verified": True,
        "name": "Google User",
        "picture": "https://example.com/pic.png",
        "firebase": {"sign_in_provider": "google.com"},
    }
    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token", return_value=mocked_claims
    ):
        ok_res = client.post(
            "/google-login", json={"idToken": "valid-mock-firebase-id-token-value"}
        )
        assert ok_res.status_code == 200
        body = ok_res.json()
        assert body["access_token"]
        assert body["user"]["loginType"] == "Google"

    # Existing email/password user cannot be auto-linked via Google login
    _signup_user(client, "Email User", "emailonly@example.com")
    email_only_claims = {
        "aud": "resilens-ai-test-project",
        "iss": "https://securetoken.google.com/resilens-ai-test-project",
        "uid": "firebase-uid-999",
        "email": "emailonly@example.com",
        "email_verified": True,
        "name": "Email User",
        "firebase": {"sign_in_provider": "google.com"},
    }
    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token", return_value=email_only_claims
    ):
        conflict_res = client.post(
            "/google-login", json={"idToken": "valid-mock-firebase-id-token-value"}
        )
        assert conflict_res.status_code == 409


def test_upload_validation_and_pdf_docx_txt_extraction(test_env):
    client, _, _, _ = test_env
    token = _signup_user(client, "Uploader", "uploader@example.com").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Unsupported extension
    bad_ext = client.post(
        "/analyze",
        headers=headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
        data={"job_description": "Developer"},
    )
    assert bad_ext.status_code == 400

    # Fake PDF content
    bad_pdf = client.post(
        "/analyze",
        headers=headers,
        files={"file": ("fake.pdf", b"not actually a pdf", "application/pdf")},
        data={"job_description": "Developer"},
    )
    assert bad_pdf.status_code == 400

    # Oversized upload (> 10 MB)
    oversized = b"%PDF-" + (b"0" * (10 * 1024 * 1024 + 64))
    big_res = client.post(
        "/analyze",
        headers=headers,
        files={"file": ("huge.pdf", oversized, "application/pdf")},
        data={"job_description": "Developer"},
    )
    assert big_res.status_code == 413

    # Valid DOCX
    docx_res = client.post(
        "/analyze",
        headers=headers,
        files={
            "file": (
                "resume.docx",
                _make_docx_bytes(SAMPLE_RESUME_TEXT),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"job_description": "Python Engineer"},
    )
    assert docx_res.status_code == 200
    assert docx_res.json()["result"] in ("Shortlisted", "Rejected")

    # Valid TXT
    txt_res = client.post(
        "/analyze",
        headers=headers,
        files={"file": ("resume.txt", SAMPLE_RESUME_TEXT.encode("utf-8"), "text/plain")},
        data={"job_description": "Python Engineer"},
    )
    assert txt_res.status_code == 200
    assert txt_res.json()["result"] in ("Shortlisted", "Rejected")
