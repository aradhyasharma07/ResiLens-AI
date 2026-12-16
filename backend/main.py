from contextlib import asynccontextmanager
from datetime import datetime, timezone
import io
import os
import pickle
import re
import uuid
from typing import Any, Optional

import certifi
import fitz
import gridfs
from bson import ObjectId
from bson.errors import InvalidId
from docx import Document
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from openai import OpenAI
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import DuplicateKeyError
from werkzeug.security import check_password_hash, generate_password_hash

from auth import (
    RateLimiter,
    create_access_token,
    decode_access_token,
    verify_google_credential,
)
from models import (
    AuthResponse,
    ChatRequest,
    GoogleLoginModel,
    LoginModel,
    SignupModel,
    UserResponse,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "").strip()
MONGO_URI = os.getenv("MONGO_URI", "").strip()
MODEL_NAME = os.getenv("OPENROUTER_MODEL", "openrouter/auto").strip() or "openrouter/auto"

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,https://resilens-ai-frontend.onrender.com",
    ).split(",")
    if origin.strip()
]

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
UPLOAD_CHUNK_SIZE = 64 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
CONTENT_TYPE_MAP = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain; charset=utf-8",
}

client_ai: Optional[OpenAI] = (
    OpenAI(base_url="https://openrouter.ai/api/v1", api_key=OPENROUTER_API_KEY)
    if OPENROUTER_API_KEY
    else None
)

mongo_client: Optional[MongoClient] = (
    MongoClient(MONGO_URI, tlsCAFile=certifi.where(), serverSelectionTimeoutMS=5000)
    if MONGO_URI
    else None
)
db = mongo_client["resilens_ai"] if mongo_client is not None else None
collection = db["resume_analysis"] if db is not None else None
users_collection = db["users"] if db is not None else None
fs: Optional[gridfs.GridFS] = gridfs.GridFS(db) if db is not None else None

rate_limiter = RateLimiter()
bearer_scheme = HTTPBearer(auto_error=False)

INVALID_DOCUMENT_KEYWORDS = [
    "assignment",
    "chapter",
    "unit",
    "lecture",
    "notes",
    "question bank",
    "semester",
    "operating system",
    "data structure",
    "computer networks",
]

with open(os.path.join(BASE_DIR, "model.pkl"), "rb") as f:
    ml_model = pickle.load(f)

with open(os.path.join(BASE_DIR, "vectorizer.pkl"), "rb") as f:
    vectorizer = pickle.load(f)


def ensure_indexes() -> None:
    if users_collection is not None:
        users_collection.create_index([("email", ASCENDING)], unique=True)
    if collection is not None:
        collection.create_index([("userId", ASCENDING), ("_id", DESCENDING)])


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        ensure_indexes()
    except Exception:
        pass
    yield


app = FastAPI(title="ResiLens AI API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _format_user_response(user_doc: dict[str, Any]) -> UserResponse:
    provider = user_doc.get("authProvider", "email")
    login_type = "Google" if provider == "google" else "Email"
    joined_at = user_doc.get("joinedAt")
    if not joined_at:
        created_at = user_doc.get("createdAt")
        if isinstance(created_at, datetime):
            joined_at = created_at.strftime("%d %b %Y")
        else:
            joined_at = datetime.now(timezone.utc).strftime("%d %b %Y")
    return UserResponse(
        id=str(user_doc["_id"]),
        name=user_doc.get("name", "ResiLens User"),
        email=user_doc["email"],
        loginType=login_type,
        joinedAt=joined_at,
        picture=user_doc.get("picture", ""),
    )


def _require_db() -> None:
    if users_collection is None or collection is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict[str, Any]:
    _require_db()
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    payload = decode_access_token(credentials.credentials)
    user_id = str(payload.get("sub") or "")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )

    try:
        oid: Any = ObjectId(user_id)
    except InvalidId:
        oid = user_id

    user_doc = users_collection.find_one({"_id": oid})
    if not user_doc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer exists.",
        )

    return {
        "id": str(user_doc["_id"]),
        "email": user_doc["email"],
        "name": user_doc.get("name", "ResiLens User"),
        "doc": user_doc,
    }


def _sanitize_filename(raw_name: Optional[str]) -> str:
    base = os.path.basename(raw_name or "resume.pdf")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    return cleaned[:120] if cleaned else "resume.pdf"


def _validate_upload_content(ext: str, file_bytes: bytes) -> None:
    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if ext == ".pdf":
        if not file_bytes.lstrip().startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PDF file.",
            )
    elif ext == ".docx":
        if not file_bytes.startswith(b"PK\x03\x04"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid DOCX file.",
            )
    elif ext == ".txt":
        if b"\x00" in file_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid TXT file.",
            )


async def _read_bounded_upload(file: UploadFile) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await file.read(UPLOAD_CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File exceeds the 10 MB upload limit.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    text = ""
    with fitz.open(stream=file_bytes, filetype="pdf") as pdf_document:
        for page in pdf_document:
            text += page.get_text() + "\n"
    return text


def extract_text_from_docx(file_bytes: bytes) -> str:
    text = ""
    doc = Document(io.BytesIO(file_bytes))
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    lower_name = filename.lower()
    if lower_name.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    if lower_name.endswith(".docx"):
        return extract_text_from_docx(file_bytes)
    return file_bytes.decode("utf-8", errors="ignore")


def validate_resume_structure(resume_text: str) -> bool:
    cleaned_text = resume_text.lower().strip()
    if len(cleaned_text) < 80:
        return False

    positive_signals = 0
    resume_keywords = [
        "experience",
        "education",
        "skills",
        "project",
        "projects",
        "internship",
        "work",
        "linkedin",
        "github",
        "email",
        "phone",
        "developer",
        "engineer",
        "react",
        "python",
        "javascript",
    ]
    for keyword in resume_keywords:
        if keyword in cleaned_text:
            positive_signals += 1

    invalid_signals = 0
    for keyword in INVALID_DOCUMENT_KEYWORDS:
        if keyword in cleaned_text:
            invalid_signals += 1

    if invalid_signals >= 4:
        return False

    return positive_signals >= 2


def predict_resume_ml(resume_text: str) -> tuple[str, float, int, int]:
    vec = vectorizer.transform([resume_text])
    proba = ml_model.predict_proba(vec)[0]
    shortlisted_prob = float(proba[1])
    rejected_prob = float(proba[0])

    if shortlisted_prob >= 0.50:
        prediction = "Shortlisted"
        confidence = float(round(min(shortlisted_prob * 120, 99), 2))
    else:
        prediction = "Rejected"
        confidence = float(round(rejected_prob * 100, 2))

    skills_match = int(min(confidence + 5, 100))
    experience_fit = int(min(confidence * 0.9, 100))
    return prediction, confidence, skills_match, experience_fit


def generate_ai_response(prompt: str) -> str:
    if client_ai is None:
        return "AI feedback temporarily unavailable."
    try:
        response = client_ai.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional ATS recruiter assistant.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.5,
            max_tokens=250,
        )
        content = response.choices[0].message.content
        return content.strip() if content else "AI feedback temporarily unavailable."
    except Exception:
        return "AI feedback temporarily unavailable."


def get_ai_feedback(
    resume_text: str,
    jd_text: str,
    score: float,
    final_result: str,
) -> str:
    prompt = f"""
You are a professional recruiter.

Resume Match Score: {score}%
Final Result: {final_result}

Job Description:
{jd_text}

Resume:
{resume_text[:2500]}
"""
    return generate_ai_response(prompt)


def _serialize_analysis(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "_id": str(doc["_id"]),
        "fileName": doc.get("fileName", "Resume"),
        "result": doc.get("result", "Unknown"),
        "confidence": doc.get("confidence", 0),
        "skillsMatch": doc.get("skillsMatch", 0),
        "experienceFit": doc.get("experienceFit", 0),
        "feedback": doc.get("feedback", ""),
        "matchedSkills": doc.get("matchedSkills", []),
        "preview": doc.get("preview", ""),
        "jobDescription": doc.get("jobDescription", ""),
        "time": doc.get("time", ""),
        "analysisMode": doc.get("analysisMode", "standard"),
        "hasResumeFile": bool(doc.get("gridfsFileId")),
    }


@app.get("/health")
def health_check():
    db_status = "disconnected"
    overall_status = "degraded"
    if mongo_client is not None:
        try:
            mongo_client.admin.command("ping")
            db_status = "connected"
            overall_status = "ok"
        except Exception:
            db_status = "unreachable"
    return {
        "status": overall_status,
        "database": db_status,
        "ml_model": "loaded" if ml_model is not None and vectorizer is not None else "unavailable",
    }


@app.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def signup(user: SignupModel, request: Request):
    _require_db()
    rate_limiter.check(f"signup:{_client_ip(request)}", max_requests=10, window_seconds=60)

    existing_user = users_collection.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    joined_at = now.strftime("%d %b %Y")
    doc = {
        "name": user.name,
        "email": user.email,
        "password": generate_password_hash(user.password),
        "authProvider": "email",
        "picture": "",
        "joinedAt": joined_at,
        "createdAt": now,
    }

    try:
        inserted = users_collection.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    doc["_id"] = inserted.inserted_id
    token = create_access_token(str(inserted.inserted_id), user.email)
    return AuthResponse(
        message="Account created successfully",
        access_token=token,
        user=_format_user_response(doc),
    )


@app.post("/login", response_model=AuthResponse)
async def login(user: LoginModel, request: Request):
    _require_db()
    rate_limiter.check(f"login:{_client_ip(request)}", max_requests=15, window_seconds=60)

    existing_user = users_collection.find_one({"email": user.email})
    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    password_hash = existing_user.get("password")
    if existing_user.get("authProvider") == "google" or not password_hash:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account uses Google Sign-In. Please continue with Google.",
        )

    if not check_password_hash(password_hash, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(str(existing_user["_id"]), existing_user["email"])
    return AuthResponse(
        message="Login successful",
        access_token=token,
        user=_format_user_response(existing_user),
    )


@app.post("/google-login", response_model=AuthResponse)
async def google_login(payload: GoogleLoginModel, request: Request):
    _require_db()
    rate_limiter.check(f"google:{_client_ip(request)}", max_requests=15, window_seconds=60)

    google_user = verify_google_credential(payload.credential)
    existing_user = users_collection.find_one({"email": google_user["email"]})

    if existing_user:
        if existing_user.get("authProvider", "email") != "google":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists using email/password login. Please sign in with your password.",
            )
        users_collection.update_one(
            {"_id": existing_user["_id"]},
            {
                "$set": {
                    "name": google_user["name"],
                    "picture": google_user["picture"],
                    "googleSub": google_user["googleSub"],
                }
            },
        )
        existing_user["name"] = google_user["name"]
        existing_user["picture"] = google_user["picture"]
        user_doc = existing_user
    else:
        now = datetime.now(timezone.utc)
        user_doc = {
            "name": google_user["name"],
            "email": google_user["email"],
            "authProvider": "google",
            "googleSub": google_user["googleSub"],
            "picture": google_user["picture"],
            "joinedAt": now.strftime("%d %b %Y"),
            "createdAt": now,
        }
        try:
            inserted = users_collection.insert_one(user_doc)
            user_doc["_id"] = inserted.inserted_id
        except DuplicateKeyError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

    token = create_access_token(str(user_doc["_id"]), user_doc["email"])
    return AuthResponse(
        message="Google login successful",
        access_token=token,
        user=_format_user_response(user_doc),
    )


@app.get("/me", response_model=UserResponse)
def get_me(current_user: dict[str, Any] = Depends(get_current_user)):
    return _format_user_response(current_user["doc"])


@app.post("/analyze")
async def analyze_resume(
    request: Request,
    file: UploadFile = File(...),
    job_description: str = Form(...),
    analysis_mode: str = Form("standard"),
    current_user: dict[str, Any] = Depends(get_current_user),
):
    _require_db()
    rate_limiter.check(f"analyze:{current_user['id']}", max_requests=20, window_seconds=60)

    if not job_description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Job description is required.",
        )

    safe_filename = _sanitize_filename(file.filename)
    _, ext = os.path.splitext(safe_filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload PDF, DOCX, or TXT.",
        )

    file_bytes = await _read_bounded_upload(file)
    _validate_upload_content(ext, file_bytes)

    try:
        resume_text = extract_resume_text(safe_filename, file_bytes)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not parse the uploaded document.",
        )

    if not resume_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract text from resume.",
        )

    now_str = datetime.now().strftime("%d %b %Y, %I:%M %p")
    is_valid_resume = validate_resume_structure(resume_text)
    if not is_valid_resume:
        return {
            "fileName": safe_filename,
            "result": "Rejected",
            "confidence": 0,
            "skillsMatch": 0,
            "experienceFit": 0,
            "feedback": "The uploaded document does not appear to be a valid professional resume.",
            "matchedSkills": [],
            "preview": resume_text[:1500],
            "jobDescription": job_description,
            "time": now_str,
            "analysisMode": analysis_mode,
            "hasResumeFile": False,
        }

    final_result, final_score, skills_match, experience_fit = predict_resume_ml(resume_text)

    try:
        ai_feedback = get_ai_feedback(
            resume_text,
            job_description,
            final_score,
            final_result,
        )
    except Exception:
        ai_feedback = "Resume analyzed successfully."

    gridfs_file_id: Optional[str] = None
    if fs is not None:
        stored_name = f"{uuid.uuid4()}_{safe_filename}"
        gridfs_id = fs.put(
            file_bytes,
            filename=stored_name,
            originalFilename=safe_filename,
            contentType=CONTENT_TYPE_MAP.get(ext, "application/octet-stream"),
            userId=current_user["id"],
        )
        gridfs_file_id = str(gridfs_id)

    record = {
        "userId": current_user["id"],
        "fileName": safe_filename,
        "result": final_result,
        "confidence": final_score,
        "skillsMatch": skills_match,
        "experienceFit": experience_fit,
        "feedback": ai_feedback,
        "matchedSkills": [],
        "preview": resume_text[:4000],
        "jobDescription": job_description,
        "time": now_str,
        "analysisMode": analysis_mode,
        "gridfsFileId": gridfs_file_id,
        "createdAt": datetime.now(timezone.utc),
    }

    try:
        inserted = collection.insert_one(record)
    except Exception:
        if fs is not None and gridfs_file_id:
            try:
                fs.delete(ObjectId(gridfs_file_id))
            except Exception:
                pass
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save analysis result.",
        )

    record["_id"] = inserted.inserted_id
    return _serialize_analysis(record)


@app.get("/history")
def get_history(current_user: dict[str, Any] = Depends(get_current_user)):
    _require_db()
    cursor = (
        collection.find({"userId": current_user["id"]})
        .sort("_id", DESCENDING)
        .limit(100)
    )
    return [_serialize_analysis(item) for item in cursor]


@app.get("/stats")
def get_stats(current_user: dict[str, Any] = Depends(get_current_user)):
    _require_db()
    records = list(
        collection.find({"userId": current_user["id"]})
        .sort("_id", DESCENDING)
        .limit(200)
    )
    total = len(records)
    shortlisted = sum(1 for item in records if item.get("result") == "Shortlisted")
    rejected = sum(1 for item in records if item.get("result") == "Rejected")
    avg_confidence = (
        round(sum(float(item.get("confidence", 0)) for item in records) / total, 1)
        if total > 0
        else 0.0
    )
    shortlist_rate = round((shortlisted / total) * 100, 1) if total > 0 else 0.0

    return {
        "totalAnalyses": total,
        "shortlistedCount": shortlisted,
        "rejectedCount": rejected,
        "shortlistRate": shortlist_rate,
        "averageConfidence": avg_confidence,
        "recentAnalyses": [_serialize_analysis(item) for item in records[:5]],
    }


@app.get("/analyses/{analysis_id}/resume")
def get_analysis_resume(
    analysis_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    _require_db()
    try:
        oid = ObjectId(analysis_id)
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis ID.",
        )

    record = collection.find_one({"_id": oid, "userId": current_user["id"]})
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis record not found.",
        )

    gridfs_id_str = record.get("gridfsFileId")
    if not gridfs_id_str or fs is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Original resume file is unavailable.",
        )

    try:
        grid_out = fs.get(ObjectId(gridfs_id_str))
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Original resume file is unavailable.",
        )

    safe_name = _sanitize_filename(record.get("fileName", "resume.pdf"))
    media_type = getattr(grid_out, "contentType", None) or "application/octet-stream"

    return StreamingResponse(
        io.BytesIO(grid_out.read()),
        media_type=media_type,
        headers={
            "Content-Disposition": f'inline; filename="{safe_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.delete("/analyses/{analysis_id}")
def delete_analysis(
    analysis_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    _require_db()
    try:
        oid = ObjectId(analysis_id)
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis ID.",
        )

    record = collection.find_one({"_id": oid, "userId": current_user["id"]})
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis record not found.",
        )

    gridfs_id_str = record.get("gridfsFileId")
    if gridfs_id_str and fs is not None:
        try:
            fs.delete(ObjectId(gridfs_id_str))
        except Exception:
            pass

    collection.delete_one({"_id": oid, "userId": current_user["id"]})
    return {"message": "Analysis deleted successfully."}


@app.post("/chat")
async def chat(
    payload: ChatRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    rate_limiter.check(f"chat:{current_user['id']}", max_requests=30, window_seconds=60)

    if client_ai is None:
        return {"reply": "Recruiter assistant is temporarily unavailable."}

    try:
        response = client_ai.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": "You are ResiLens AI recruiter assistant.",
                },
                {
                    "role": "user",
                    "content": payload.message.strip(),
                },
            ],
            max_tokens=300,
            temperature=0.7,
        )
        reply = response.choices[0].message.content
        return {"reply": reply or "I could not generate a response right now."}
    except Exception:
        return {"reply": "I could not process that request right now."}
