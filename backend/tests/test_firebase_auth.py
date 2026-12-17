import os
import sys
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
import pytest
from bson import ObjectId
from fastapi.testclient import TestClient
from firebase_admin import auth as fb_auth

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ["MONGO_URI"] = ""
os.environ["OPENROUTER_API_KEY"] = ""
os.environ.setdefault("JWT_SECRET_KEY", "test-only-super-secret-jwt-key-32bytes")
os.environ.setdefault("FIREBASE_PROJECT_ID", "resilens-ai-test-project")

import main  # noqa: E402
from tests.test_phase2_security_and_auth import (  # noqa: E402
    FakeCollection,
    FakeGridFS,
    FakeMongoClient,
)


@pytest.fixture()
def fb_client(monkeypatch):
    fake_users = FakeCollection()
    fake_analyses = FakeCollection()
    fake_fs = FakeGridFS()
    fake_mongo = FakeMongoClient()

    monkeypatch.setattr(main, "users_collection", fake_users)
    monkeypatch.setattr(main, "collection", fake_analyses)
    monkeypatch.setattr(main, "fs", fake_fs)
    monkeypatch.setattr(main, "mongo_client", fake_mongo)
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "resilens-ai-test-project")
    main.rate_limiter.reset()

    return TestClient(main.app), fake_users, fake_analyses


def _claims(
    uid: str = "uid-100",
    email: str = "recruiter@example.com",
    email_verified: bool = True,
    project_id: str = "resilens-ai-test-project",
    provider: str = "google.com",
):
    return {
        "aud": project_id,
        "iss": f"https://securetoken.google.com/{project_id}",
        "uid": uid,
        "email": email,
        "email_verified": email_verified,
        "name": "Firebase Recruiter",
        "picture": "https://example.com/avatar.png",
        "firebase": {"sign_in_provider": provider},
    }


def test_firebase_valid_login_reuse_and_jwt_renewal(fb_client):
    client, fake_users, fake_analyses = fb_client
    claims = _claims()

    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token", return_value=claims
    ) as verify_mock:
        first = client.post(
            "/google-login",
            json={"idToken": "valid-firebase-id-token-first"},
        )
        assert first.status_code == 200
        verify_mock.assert_called_with(
            "valid-firebase-id-token-first", app="mock-app", check_revoked=True
        )
        first_body = first.json()
        user_id = first_body["user"]["id"]
        assert first_body["user"]["loginType"] == "Google"

        # Seed a user-owned analysis record
        fake_analyses.insert_one(
            {
                "userId": user_id,
                "fileName": "candidate.pdf",
                "result": "Shortlisted",
                "overallScore": 75.0,
            }
        )

        # Simulate expired application JWT
        expired_jwt = jwt.encode(
            {
                "sub": user_id,
                "email": claims["email"],
                "iat": int((datetime.now(timezone.utc) - timedelta(hours=26)).timestamp()),
                "exp": int((datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()),
            },
            os.environ["JWT_SECRET_KEY"],
            algorithm="HS256",
        )
        assert (
            client.get("/me", headers={"Authorization": f"Bearer {expired_jwt}"}).status_code
            == 401
        )

        # Renew JWT using fresh Firebase ID token -> reuses exact same MongoDB user
        renewed = client.post(
            "/google-login",
            json={"idToken": "valid-firebase-id-token-renewed"},
        )
        assert renewed.status_code == 200
        renewed_body = renewed.json()
        assert renewed_body["user"]["id"] == user_id
        assert len(fake_users.docs) == 1
        assert fake_users.docs[0]["firebaseUid"] == "uid-100"

        new_token = renewed_body["access_token"]
        me_res = client.get("/me", headers={"Authorization": f"Bearer {new_token}"})
        assert me_res.status_code == 200
        hist_res = client.get("/history", headers={"Authorization": f"Bearer {new_token}"})
        assert hist_res.status_code == 200
        assert len(hist_res.json()) == 1
        assert hist_res.json()[0]["fileName"] == "candidate.pdf"


def test_firebase_legacy_google_user_migration(fb_client):
    client, fake_users, _ = fb_client
    legacy_id = fake_users.insert_one(
        {
            "name": "Legacy Google",
            "email": "legacyg@example.com",
            "authProvider": "google",
            "googleSub": "old-sub-1",
            "joinedAt": "01 Dec 2026",
        }
    ).inserted_id

    claims = _claims(uid="new-fb-uid-1", email="legacyg@example.com")
    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token", return_value=claims
    ):
        res = client.post(
            "/google-login", json={"idToken": "valid-firebase-id-token-legacy"}
        )
        assert res.status_code == 200
        assert res.json()["user"]["id"] == str(legacy_id)
        assert fake_users.docs[0]["firebaseUid"] == "new-fb-uid-1"


def test_firebase_token_error_and_claim_rejections(fb_client):
    client, _, _ = fb_client

    error_cases = [
        (fb_auth.InvalidIdTokenError("bad"), 401),
        (fb_auth.ExpiredIdTokenError("exp", None), 401),
        (fb_auth.RevokedIdTokenError("rev"), 401),
        (fb_auth.UserDisabledError("dis"), 403),
    ]
    for exc, expected_code in error_cases:
        with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
            "firebase_auth.fb_auth.verify_id_token", side_effect=exc
        ):
            res = client.post(
                "/google-login", json={"idToken": "invalid-or-expired-token-payload"}
            )
            assert res.status_code == expected_code

    bad_claim_cases = [
        _claims(project_id="other-unrelated-project"),
        _claims(email_verified=False),
        _claims(provider="password"),
    ]
    for bad_claims in bad_claim_cases:
        with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
            "firebase_auth.fb_auth.verify_id_token", return_value=bad_claims
        ):
            res = client.post(
                "/google-login", json={"idToken": "valid-sig-but-bad-claims-token"}
            )
            assert res.status_code == 401


def test_firebase_conflict_and_cross_user_isolation(fb_client):
    client, _, fake_analyses = fb_client

    # Email/password account must NOT be merged automatically
    signup_res = client.post(
        "/signup",
        json={
            "name": "Password Owner",
            "email": "owner@example.com",
            "password": "StrongPassword123",
        },
    )
    assert signup_res.status_code == 201
    pw_token = signup_res.json()["access_token"]
    pw_user_id = signup_res.json()["user"]["id"]

    rec_id = fake_analyses.insert_one(
        {
            "userId": pw_user_id,
            "fileName": "private_owner.pdf",
            "result": "Shortlisted",
            "overallScore": 82.0,
        }
    ).inserted_id

    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token",
        return_value=_claims(uid="uid-conflict", email="owner@example.com"),
    ):
        conflict = client.post(
            "/google-login", json={"idToken": "valid-firebase-token-conflict"}
        )
        assert conflict.status_code == 409

    # Different Google user cannot access Password Owner's records
    with patch("firebase_auth.get_firebase_app", return_value="mock-app"), patch(
        "firebase_auth.fb_auth.verify_id_token",
        return_value=_claims(uid="uid-other", email="other@example.com"),
    ):
        other_res = client.post(
            "/google-login", json={"idToken": "valid-firebase-token-other"}
        )
        assert other_res.status_code == 200
        other_token = other_res.json()["access_token"]

        assert (
            client.get(
                "/history", headers={"Authorization": f"Bearer {other_token}"}
            ).json()
            == []
        )
        assert (
            client.get(
                f"/analyses/{rec_id}/resume",
                headers={"Authorization": f"Bearer {other_token}"},
            ).status_code
            == 404
        )
        assert (
            client.get(
                "/me", headers={"Authorization": f"Bearer {pw_token}"}
            ).status_code
            == 200
        )
