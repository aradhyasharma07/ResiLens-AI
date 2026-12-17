<div align="center">

# ResiLens AI

### Explainable Resume Screening, Job Matching & Recruiter Decision Support

A full-stack AI/NLP resume screening platform that pairs deterministic resume-to-job-description compatibility analysis, curated technical skill extraction, Firebase Google Authentication, user-isolated MongoDB/GridFS storage, OpenRouter recruiter feedback, and downloadable A4 PDF reports.

[![Live Frontend](https://img.shields.io/badge/Live%20App-ResiLens%20AI-176B47?style=for-the-badge&logo=render&logoColor=white)](https://resilens-ai-frontend.onrender.com/)
[![API Documentation](https://img.shields.io/badge/API%20Docs-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://resilens-ai-backend.onrender.com/docs)

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2B%20GridFS-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Firebase Auth](https://img.shields.io/badge/Firebase-Auth-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)

[Overview](#overview) · [Features](#key-features) · [Architecture](#system-architecture) · [Scoring Methodology](#compatibility-scoring-methodology) · [API](#api-reference) · [Setup](#getting-started) · [Render Deployment](#render-deployment)

</div>

---

## Overview

ResiLens AI 2.0 transforms manual resume screening into an explainable, evidence-backed workflow designed strictly to **support human review** rather than automate hiring decisions.

Each screening request parses PDF, DOCX (including tables), or TXT documents, validates resume structure, extracts matched and missing technical skills against the supplied job description, computes an explainable heuristic compatibility score, runs a clearly separated experimental baseline classifier, generates concise or deep recruiter feedback via OpenRouter (with deterministic fallback), persists the original document privately in MongoDB GridFS, and exports branded ReportLab A4 evaluation PDFs on demand.

> **Responsible Use Notice:** Screening metrics are heuristic decision-support indicators, not calibrated probabilities of hiring success or automated employment decisions.

---

## Live Application

| Service | URL |
| :--- | :--- |
| Frontend Static Site | https://resilens-ai-frontend.onrender.com |
| Backend FastAPI Service | https://resilens-ai-backend.onrender.com |
| Interactive OpenAPI Docs | https://resilens-ai-backend.onrender.com/docs |
| Source Repository | https://github.com/aradhyasharma07/ResiLens-AI |

> Free-tier Render Web Services spin down during inactivity and may experience a 30–60 second cold start on the first request.

---

## Key Features

| Feature | Implementation |
| :--- | :--- |
| **Document Parsing & Validation** | Extracts text from PDF (`PyMuPDF`), DOCX paragraphs & tables (`python-docx`), and UTF-8 TXT files up to 10 MB with magic-byte validation and resume-structure checks. |
| **Genuine Resume-JD Matching** | Extracts curated technical skills with alias & word-boundary precision (`Java` vs `JavaScript`, `C` vs `C++`, `React` vs `React Native`) plus TF-IDF cosine textual similarity. |
| **Explainable Scoring** | Combines weighted skills match (50%), TF-IDF textual similarity (30%), and explicit experience fit (20%), redistributing weights proportionally when a component is unavailable. |
| **Standard & Deep AI Feedback** | Generates structured Markdown feedback via OpenRouter (`openrouter/auto`) with PII redaction, prompt-injection delimiters, and deterministic fallback if AI is unavailable. |
| **Context-Aware Recruiter Assistant** | Floating Markdown chatbot (with GFM tables, bounded history, and ownership verification) grounded in authoritative backend metrics for the active analysis. |
| **Downloadable A4 PDF Reports** | In-memory ReportLab PDF generator (`GET /analyses/{id}/report`) with circular compatibility gauge, metric bars, skill breakdown, feedback, methodology notes, and page numbers. |
| **Firebase Auth & JWT Security** | Email/password signup & login (`Werkzeug` salted hashes) plus Firebase Google Sign-In verified server-side via `firebase-admin` (`check_revoked=True`), issuing short-lived `HS256` application JWTs with automatic renewal. |
| **Private MongoDB & GridFS Storage** | Strict per-user `userId` isolation across `/analyze`, `/history`, `/stats`, `/chat`, `/analyses/{id}/resume`, `/analyses/{id}/report`, and `DELETE /analyses/{id}`. |
| **Editorial SaaS UI & WebGL Backgrounds** | Forest-green & ivory light/dark themes (`Cormorant Garamond`, `Outfit`, `JetBrains Mono`) featuring React Bits **Grainient**, **Aurora**, and **Silk** backgrounds with reduced-motion and pause/resume controls. |

---

## System Architecture

```mermaid
flowchart TD
    U["Recruiter / User"] --> FE["Next.js 15 Static Export (App Router)"]
    FE <-->|Firebase SDK Google Sign-In| FB["Firebase Authentication"]
    FE <-->|HTTPS + Bearer JWT| API["FastAPI Backend"]

    API --> AUTH["JWT & Firebase Admin Verification"]
    API --> PARSE["PDF / DOCX (Tables) / TXT Parser"]
    PARSE --> MATCH["matcher.py: Skills Taxonomy + TF-IDF Cosine + Experience"]
    PARSE --> BASE["Legacy Baseline: model.pkl + vectorizer.pkl"]
    MATCH --> LLM["OpenRouter AI Feedback & Chat (PII-Redacted)"]
    MATCH --> PDF["report_service.py: In-Memory ReportLab A4 PDF"]

    API <--> MDB["MongoDB Atlas (users & resume_analysis)"]
    API <--> GFS["MongoDB GridFS (Private Original Resumes)"]
```

### Authentication & JWT Renewal Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend as Next.js Frontend
    participant Firebase as Firebase Auth
    participant Backend as FastAPI Backend

    User->>Frontend: Click Continue with Google
    Frontend->>Firebase: signInWithPopup (GoogleAuthProvider)
    Firebase-->>Frontend: Firebase ID Token
    Frontend->>Backend: POST /google-login { idToken }
    Backend->>Firebase: firebase_admin.auth.verify_id_token(check_revoked=True)
    Backend-->>Frontend: Application HS256 JWT + User Profile
    Note over Frontend,Backend: When JWT nears expiry or returns 401 on safe GET/HEAD,<br/>Frontend exchanges a fresh Firebase ID Token once (shared lock).
```

### Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15.5.31 (`output: "export"`, `trailingSlash: true`), React 19, TypeScript 5, Tailwind CSS 4 |
| **UI, Icons & Markdown** | Lucide React, React Icons, `react-markdown`, `remark-gfm`, React Bits (`Grainient`, `Aurora`, `Silk` WebGL2 shaders) |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic v2 |
| **NLP & Matching** | Scikit-learn (`TfidfVectorizer` cosine similarity), curated skill taxonomy, PyMuPDF (`fitz`), `python-docx` |
| **Legacy ML Baseline** | Scikit-learn Logistic Regression (`model.pkl`, `vectorizer.pkl`) trained on 60 bundled sample documents |
| **Generative AI** | OpenAI Python SDK targeting OpenRouter (`openrouter/auto`, configurable via `OPENROUTER_MODEL`) |
| **Authentication & Security** | `firebase-admin`, PyJWT (`HS256`), Werkzeug password hashing, sliding-window rate limiting, `no-store` cache headers |
| **Storage & PDF Reports** | MongoDB Atlas (`pymongo`), MongoDB GridFS, ReportLab (`reportlab`) |
| **Deployment** | Render Static Site (Frontend) + Render Web Service (Backend) |

---

## Resume Analysis Pipeline & Compatibility Scoring Methodology

1. **Upload & Validation:** Streams upload up to 10 MB, checks extension (`.pdf`, `.docx`, `.txt`) and magic bytes (`%PDF-`, `PK\x03\x04`, non-binary UTF-8), extracts text (including DOCX tables), and validates resume structure without falsely penalizing student/academic resumes.
2. **Skill Extraction & Required vs. Preferred Weighting:**
   - Identifies technical skills present in the job description and resume from a curated taxonomy (languages, frameworks, databases, cloud, DevOps, ML/data, developer tools).
   - Splits JD sections into **Required** vs. **Preferred** when headings/markers are explicit.
   - When both required and preferred JD skills are detected:
     `skillsMatch = 0.80 * (matchedRequired / totalRequired) + 0.20 * (matchedPreferred / totalPreferred)` (scaled to 0–100%).
   - Otherwise, `skillsMatch` equals the matched proportion of detected JD skills. If no JD skills are recognized in the taxonomy, `skillsMatch` is returned as `null` (`Unavailable`).
3. **TF-IDF Textual Similarity:** Computes lexical cosine similarity between the resume and job description using a lightweight per-request `TfidfVectorizer` (separate from the legacy `vectorizer.pkl`). Empty/stopword-only inputs return `0.0` or `Unavailable` gracefully.
4. **Experience Fit:** Extracts explicit numeric year requirements from the JD and comparable resume duration evidence when explicitly stated. When sufficient comparable evidence does not exist, `experienceFit` returns `null` (`Unavailable`) rather than inventing a score.
5. **Overall Compatibility Formula & Weight Redistribution:**
   - Base heuristic weights: **50% Skills Match**, **30% TF-IDF Textual Similarity**, **20% Experience Fit**.
   - Whenever any component is `Unavailable`, its base weight is excluded and the remaining available component weights are **normalized proportionally to sum to 100%** (for example, when Experience Fit is unavailable and Skills + Similarity are available: `Skills Weight = 0.50 / 0.80 = 62.5%`, `Similarity Weight = 0.30 / 0.80 = 37.5%`, `Experience Weight = 0%`).
6. **Legacy ML Baseline (Experimental):** Preserves inference from the bundled `model.pkl` and `vectorizer.pkl` (trained on 60 samples: 30 shortlisted, 30 rejected). Its raw probability is not inflated and is labeled separately under **Legacy ML Classifier — Experimental Baseline**; it does not affect `overallScore`.

---

## Project Structure

```text
ResiLens AI/
├── backend/
│   ├── data/                          # Legacy 60-sample training text files
│   ├── tests/
│   │   ├── test_firebase_auth.py      # Firebase Google login, migration & JWT renewal tests
│   │   ├── test_phase2_security_and_auth.py
│   │   ├── test_phase3_matching_and_ai.py
│   │   └── test_phase5_reports_and_consistency.py
│   ├── .env.example                   # Safe backend env placeholders
│   ├── auth.py                        # HS256 JWT helpers & in-memory RateLimiter
│   ├── firebase_auth.py               # Firebase Admin verification (check_revoked=True)
│   ├── main.py                        # FastAPI endpoints, GridFS, OpenRouter & security headers
│   ├── matcher.py                     # Genuine JD matching, skill taxonomy, experience & PII redaction
│   ├── models.py                      # Pydantic request/response schemas
│   ├── report_service.py              # ReportLab A4 PDF generator
│   ├── train_model.py                 # Legacy baseline training script
│   ├── model.pkl                      # Preserved Logistic Regression baseline
│   ├── vectorizer.pkl                 # Preserved TF-IDF baseline vectorizer
│   └── requirements.txt               # UTF-8 Python dependencies
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── backgrounds/           # Grainient, Aurora, Silk + LandingBackground & AuthBackground
│   │   │   ├── AppShell.tsx           # Collapsible sidebar, mobile drawer, theme toggle, logout
│   │   │   ├── MarkdownContent.tsx    # react-markdown + remark-gfm with link sanitization
│   │   │   ├── RecruiterAssistantChatbot.tsx
│   │   │   └── ThemeProvider.tsx
│   │   ├── dashboard/page.tsx         # Stats overview & drag-and-drop resume screening
│   │   ├── history/page.tsx           # Search, filter, sort, view, resume, PDF report, delete
│   │   ├── lib/
│   │   │   ├── api.ts                 # Centralized fetch + Google JWT auto-renewal + PDF download
│   │   │   ├── auth.ts                # Session storage & logout cleanup
│   │   │   └── firebase.ts            # Modular Firebase Auth SDK setup
│   │   ├── login/page.tsx             # Email login/signup & Firebase Google Sign-In
│   │   ├── profile/page.tsx           # Account profile, stats & theme preferences
│   │   ├── results/page.tsx           # Evaluation showcase, breakdown, PDF download & legacy card
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                   # Public landing page
│   ├── .env.local.example             # Safe frontend env placeholders
│   ├── eslint.config.mjs              # ESLint 9 + Next 15 FlatCompat configuration
│   ├── next.config.ts                 # Static export (`output: "export"`, `trailingSlash: true`)
│   └── package.json
├── .gitignore
└── README.md
```

---

## API Reference

All protected endpoints enforce `Authorization: Bearer <jwt>`, strict per-user `userId` scoping, and `Cache-Control: no-store, no-cache, must-revalidate, private`.

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns API status, MongoDB ping status, and ML artifact readiness. |
| `POST` | `/signup` | Public | Register an email/password account and return a JWT (`10/min` IP limit). |
| `POST` | `/login` | Public | Verify email/password credentials and return a JWT (`15/min` IP limit). |
| `POST` | `/google-login` | Public | Verify Firebase `idToken` (`check_revoked=True`) and return a JWT (`20/min` IP limit). |
| `GET` | `/me` | Bearer | Return the authenticated user's sanitized profile. |
| `POST` | `/analyze` | Bearer | Upload PDF/DOCX/TXT + `job_description` + `analysis_mode` (`standard`/`deep`), store file in GridFS, save & return evaluation (`20/min` user limit). |
| `GET` | `/history` | Bearer | Return up to 100 recent analysis records belonging to the authenticated user. |
| `GET` | `/stats` | Bearer | Return user-specific totals, average compatibility, shortlist baseline counts, and 5 recent analyses. |
| `GET` | `/analyses/{analysis_id}/resume` | Bearer | Stream the user's original resume from GridFS (`404` on unowned/missing records). |
| `GET` | `/analyses/{analysis_id}/report` | Bearer | Generate and stream an in-memory A4 PDF report (`application/pdf`). |
| `DELETE` | `/analyses/{analysis_id}` | Bearer | Delete an owned analysis record and its associated GridFS file. |
| `POST` | `/chat` | Bearer | Context-aware OpenRouter recruiter assistant grounded in owned `analysisId` metrics (`30/min` user limit). |

---

## Getting Started

### Prerequisites

- Python `3.12+` (verified on `3.12.6`)
- Node.js `24 LTS` or `26 Active LTS` (`26.4.0` verified locally) and npm
- MongoDB Atlas cluster URI
- Firebase project with Google Sign-In enabled + service account JSON
- OpenRouter API key

### 1. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment and install dependencies:

```powershell
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

```bash
# macOS / Linux
source venv/bin/activate
python -m pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and fill in your values (never commit `.env` or Firebase private keys):

```dotenv
MONGO_URI=your_mongodb_atlas_connection_uri
OPENROUTER_API_KEY=your_openrouter_api_key
JWT_SECRET_KEY=your_random_32_plus_char_jwt_secret
ALLOWED_ORIGINS=http://localhost:3000,https://resilens-ai-frontend.onrender.com
JWT_EXPIRE_HOURS=24
FIREBASE_PROJECT_ID=your_firebase_project_id
GOOGLE_APPLICATION_CREDENTIALS=/path/to/firebase-admin.json
```

Start the API from `backend/`:

```bash
python -m uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm ci
```

Copy `frontend/.env.local.example` to `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

Run the development server:

```bash
npm run dev
```

*(Note on Windows: if your workspace path contains `&`, invoke `node .\node_modules\next\dist\bin\next dev --turbopack` or `node .\node_modules\next\dist\bin\next build` directly instead of `npm` `.cmd` wrappers.)*

---

## Testing Instructions

Run backend syntax and automated pytest regression checks from the repository root (tests run offline using isolated mocks and synthetic resumes/JDs):

```bash
python -m py_compile backend/main.py backend/report_service.py backend/models.py backend/auth.py backend/firebase_auth.py backend/matcher.py
python -m pytest backend/tests/ -v
```

Run frontend TypeScript, ESLint, and production static export verification from `frontend/`:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Render Deployment

ResiLens AI deploys as two Render services from the same repository:

### 1. Backend Web Service (`https://resilens-ai-backend.onrender.com`)

| Setting | Value |
| :--- | :--- |
| Service Type | Web Service (Python) |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/health` |
| Secret File | Upload Firebase Admin service account JSON as `firebase-admin.json` (mounted at `/etc/secrets/firebase-admin.json`) |

**Backend Environment Variables:**
- `PYTHON_VERSION` = `3.12.6` (matches pickled `scikit-learn` artifact compatibility)
- `MONGO_URI` = your MongoDB Atlas SRV URI (allow Render egress / `0.0.0.0/0` in Atlas Network Access)
- `OPENROUTER_API_KEY` = your OpenRouter API key
- `JWT_SECRET_KEY` = random 32+ character secret
- `JWT_EXPIRE_HOURS` = `24`
- `ALLOWED_ORIGINS` = `https://resilens-ai-frontend.onrender.com`
- `FIREBASE_PROJECT_ID` = your Firebase project ID (e.g. `resilens-ai-4c457`)
- `GOOGLE_APPLICATION_CREDENTIALS` = `/etc/secrets/firebase-admin.json`
- Optional: `OPENROUTER_MODEL` (`openrouter/auto`), `OPENROUTER_TIMEOUT_SECONDS` (`25`), `OPENROUTER_SITE_URL` (`https://resilens-ai-frontend.onrender.com`)

### 2. Frontend Static Site (`https://resilens-ai-frontend.onrender.com`)

| Setting | Value |
| :--- | :--- |
| Service Type | Static Site |
| Root Directory | `frontend` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `out` |

**Frontend Environment Variables:**
- `NODE_VERSION` = `24.24.0` (Render's supported Node.js 24 LTS default through April 2028; `26.x` Active LTS also compatible)
- `NEXT_PUBLIC_API_URL` = `https://resilens-ai-backend.onrender.com`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Add `resilens-ai-frontend.onrender.com` to **Firebase Console → Authentication → Settings → Authorized domains**. Because `next.config.ts` sets `trailingSlash: true`, direct route refreshes (`/dashboard`, `/results`, `/history`, `/profile`, `/login`) resolve to `<route>/index.html` cleanly on static hosting.

---

## Limitations & Responsible AI

- **Heuristic Compatibility:** Skills matching uses a curated technical taxonomy and regex rules; niche tools or unusual abbreviations may be missed, and TF-IDF similarity reflects lexical overlap rather than deep semantic reasoning.
- **Experimental ML Baseline:** The bundled Logistic Regression model (`model.pkl` / `vectorizer.pkl`) was trained on 60 sample documents; its probability output is uncalibrated and kept strictly separate from JD compatibility.
- **Session Revocation Window:** Revoking a Firebase session blocks future `/google-login` token exchanges (`check_revoked=True`), while already-issued `HS256` application JWTs remain valid until their configured `JWT_EXPIRE_HOURS` expiration (default 24 hours).
- **Rate Limiter Scope:** The built-in rate limiter is in-memory per FastAPI worker instance.
- **External AI Data Handling:** PII redaction strips emails, phone numbers, URLs, and `@handles` before calling OpenRouter, but recruiters should avoid uploading sensitive unredacted candidate data without consent.

---

## Future Scope

- Semantic embeddings for deeper cross-phrasing job-description similarity.
- Server-side JWT blocklist / refresh revocation store for immediate session invalidation across instances.
- Redis-backed distributed rate limiting for multi-worker deployments.
- Expanded, representative benchmark datasets and fairness evaluations before any predictive modeling upgrade.

---

## Author

**Aradhya Sharma** — [GitHub Profile](https://github.com/aradhyasharma07) · [ResiLens AI Repository](https://github.com/aradhyasharma07/ResiLens-AI)

*(No standalone `LICENSE` file is currently included in this repository; add an explicit open-source license before public redistribution if desired.)*
