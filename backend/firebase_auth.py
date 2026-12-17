import os
from threading import Lock
from typing import Any

import firebase_admin
from firebase_admin import auth as fb_auth
from firebase_admin import credentials
from fastapi import HTTPException, status

_firebase_lock = Lock()


def _get_firebase_project_id() -> str:
    return os.getenv("FIREBASE_PROJECT_ID", "").strip()


def get_firebase_app() -> firebase_admin.App:
    project_id = _get_firebase_project_id()
    if not project_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google authentication service is not configured.",
        )

    with _firebase_lock:
        if firebase_admin._apps:
            return firebase_admin.get_app()

        cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
        try:
            if cred_path:
                if not os.path.isfile(cred_path):
                    raise RuntimeError("Credential file missing.")
                cred = credentials.Certificate(cred_path)
            else:
                cred = credentials.ApplicationDefault()

            return firebase_admin.initialize_app(
                cred,
                options={"projectId": project_id},
            )
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Google authentication service is unavailable.",
            )


def verify_firebase_google_token(id_token: str) -> dict[str, Any]:
    project_id = _get_firebase_project_id()
    app = get_firebase_app()

    try:
        decoded = fb_auth.verify_id_token(
            id_token,
            app=app,
            check_revoked=True,
        )
    except fb_auth.ExpiredIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google session expired. Please sign in again.",
        )
    except fb_auth.RevokedIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google session has been revoked. Please sign in again.",
        )
    except fb_auth.UserDisabledError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This Google account has been disabled.",
        )
    except (fb_auth.InvalidIdTokenError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google authentication token.",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify Google authentication right now.",
        )

    aud = decoded.get("aud")
    iss = decoded.get("iss")
    expected_iss = f"https://securetoken.google.com/{project_id}"
    if aud != project_id or iss != expected_iss:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google token does not belong to this application.",
        )

    uid = str(decoded.get("uid") or decoded.get("sub") or "").strip()
    if not uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google user identity.",
        )

    firebase_info = decoded.get("firebase") or {}
    provider = firebase_info.get("sign_in_provider")
    if provider != "google.com":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unsupported authentication provider.",
        )

    email = str(decoded.get("email") or "").strip().lower()
    email_verified = decoded.get("email_verified") is True
    if not email or not email_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account email must be verified.",
        )

    name = str(decoded.get("name") or email.split("@")[0]).strip()
    picture = str(decoded.get("picture") or "").strip()

    return {
        "uid": uid,
        "email": email,
        "email_verified": True,
        "name": name,
        "picture": picture,
        "provider": provider,
    }
