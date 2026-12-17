<div align="center">

# ResiLens AI 2.0

### Explainable Resume Screening, Job-Description Matching & AI Recruiter Decision Support

A full-stack recruitment intelligence platform pairing deterministic resume-to-job-description compatibility analysis, skill-gap detection, Firebase Google Authentication, private MongoDB GridFS storage, OpenRouter recruiter feedback, and downloadable A4 PDF reports.

[![MIT License](https://img.shields.io/badge/License-MIT-176B47?style=for-the-badge)](LICENSE)
[![Live Frontend](https://img.shields.io/badge/Live%20App-Render%20Static%20Site-176B47?style=for-the-badge&logo=render&logoColor=white)](https://resilens-ai-frontend.onrender.com)
[![Backend Swagger API](https://img.shields.io/badge/API%20Docs-FastAPI%20Swagger-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://resilens-ai-backend.onrender.com/docs)
[![Backend Health](https://img.shields.io/badge/API%20Health-Status-238A5E?style=for-the-badge&logo=fastapi&logoColor=white)](https://resilens-ai-backend.onrender.com/health)

[![Next.js](https://img.shields.io/badge/Next.js-15.5.31-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24.24.0%20Render%20LTS-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.12.6%20Target-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2B%20GridFS-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Firebase Auth](https://img.shields.io/badge/Firebase-Authentication-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Scikit-learn](https://img.shields.io/badge/Scikit--learn-1.7.2-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Live Demo Links](#live-demo-links)
- [Key Features](#key-features)
- [What Is New in ResiLens AI 2.0](#what-is-new-in-resilens-ai-20)
- [System Architecture](#system-architecture)
- [Complete Technology Stack](#complete-technology-stack)
- [Application Workflow](#application-workflow)
- [Resume Processing Pipeline](#resume-processing-pipeline)
- [Intelligent Resume-to-Job-Description Matching](#intelligent-resume-to-job-description-matching)
- [ML Classification Pipeline](#ml-classification-pipeline)
- [Explainable Matching and Scoring Methodology](#explainable-matching-and-scoring-methodology)
- [Standard and Deep Analysis Modes](#standard-and-deep-analysis-modes)
- [OpenRouter AI-Powered Recruiter Assistant](#openrouter-ai-powered-recruiter-assistant)
- [Firebase Google Authentication](#firebase-google-authentication)
- [JWT Authentication and Authorization](#jwt-authentication-and-authorization)
- [MongoDB Atlas and GridFS Storage](#mongodb-atlas-and-gridfs-storage)
- [User-Specific Analysis History and Data Isolation](#user-specific-analysis-history-and-data-isolation)
- [Professional Downloadable PDF Reports](#professional-downloadable-pdf-reports)
- [Light and Dark Themes](#light-and-dark-themes)
- [React Bits Animated Backgrounds](#react-bits-animated-backgrounds)
- [Responsive User Interface](#responsive-user-interface)
- [Repository Folder Structure](#repository-folder-structure)
- [Local Installation](#local-installation)
- [Environment Variable Configuration](#environment-variable-configuration)
- [API Endpoint Documentation](#api-endpoint-documentation)
- [Testing and Verification](#testing-and-verification)
- [Render Deployment](#render-deployment)
- [Security and Privacy Considerations](#security-and-privacy-considerations)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

---

## Project Overview

Manual resume triage forces reviewers to scan inconsistent PDFs and Word documents line by line while cross-checking shifting role requirements. **ResiLens AI 2.0** streamlines early-stage candidate review by pairing deterministic natural-language matching with structured AI feedback and human-centered guardrails.

Given a resume (`.pdf`, `.docx`, or `.txt`) and a target job description, ResiLens AI validates document structure, extracts matched and missing technical skills, computes TF-IDF textual similarity and evidence-based experience fit, generates concise or deep OpenRouter feedback with automatic deterministic fallback, stores original documents privately per user in MongoDB GridFS, and exports formatted A4 PDF evaluation reports.

> **Decision-Support Principle:** All scores, skill gaps, and model indicators in ResiLens AI are heuristic aids built strictly to assist qualified human reviewers. They are not calibrated probabilities of hiring success and must not be used as automated employment decisions.

---

## Live Demo Links

| Service | Link |
| :--- | :--- |
| Frontend Application (Render Static Site) | [https://resilens-ai-frontend.onrender.com](https://resilens-ai-frontend.onrender.com) |
| Backend Swagger API Docs | [https://resilens-ai-backend.onrender.com/docs](https://resilens-ai-backend.onrender.com/docs) |
| Backend Health Check | [https://resilens-ai-backend.onrender.com/health](https://resilens-ai-backend.onrender.com/health) |
| GitHub Repository | [https://github.com/aradhyasharma07/ResiLens-AI](https://github.com/aradhyasharma07/ResiLens-AI) |

> **Deployment Status Note:** Production deployment to Render (`resilens-ai-frontend` and `resilens-ai-backend`) has succeeded, while full end-to-end production acceptance testing in the live hosted environment is still pending. Free-tier Render Web Services may spin down after inactivity and incur a 30–60 second cold start on the initial request.

---

## Key Features

- **Multi-Format Resume Parsing:** Extracts text from `.pdf` (`PyMuPDF`), `.docx` paragraphs and tables (`python-docx`), and UTF-8 `.txt` documents up to `10 MB`, backed by extension, streaming size, and magic-byte validation.
- **Genuine Resume-JD Matching:** Combines weighted technical skill extraction (`73` curated boundary-aware skill patterns), `TfidfVectorizer` cosine similarity, and explicit experience duration comparison.
- **Transparent Score Breakdown:** Displays effective component weights (showing exact decimals such as `62.5%` / `37.5%`), skill counts, and `Unavailable` states rather than fabricated fallback scores.
- **Separated Experimental ML Baseline:** Exposes the legacy 60-sample Logistic Regression output strictly under **Legacy ML Classifier — Experimental Baseline**, completely independent of compatibility scoring.
- **Standard & Deep AI Recruiter Feedback:** Uses OpenRouter (`openrouter/auto`, configurable via `OPENROUTER_MODEL`) with candidate PII redaction and deterministic fallback when external AI is unavailable.
- **Context-Aware Recruiter Assistant:** Interactive Markdown chatbot supporting GitHub Flavored Markdown (GFM) tables, bounded history, server-verified ownership context, and deterministic skill-count consistency checks.
- **Downloadable A4 PDF Reports:** Generates branded, multi-page ReportLab evaluation reports in memory (`BytesIO`) from stored analysis records on both the Results and History pages.
- **Firebase Google Auth & Application JWTs:** Verifies Google ID tokens server-side with `firebase-admin` (`check_revoked=True`), issues signed `HS256` JWTs alongside salted email/password authentication, and renews Google user JWTs automatically.
- **Private MongoDB & GridFS Isolation:** Scopes analyses, dashboard statistics, chatbot context, GridFS resumes, PDF reports, and deletions strictly to the authenticated `userId`.
- **Editorial Forest-Green UI & Themes:** Built with `Cormorant Garamond`, `Outfit`, and `JetBrains Mono`, light/dark/system themes, mobile drawer navigation, and React Bits **Grainient**, **Aurora**, and **Silk** WebGL2 backgrounds with reduced-motion and pause/resume controls.

---

## What Is New in ResiLens AI 2.0

| Area | ResiLens 1.0 Baseline | ResiLens AI 2.0 |
| :--- | :--- | :--- |
| **Scoring** | Single 60-sample classifier confidence with heuristic offsets | Genuine skills taxonomy, TF-IDF cosine similarity, and explicit experience fit with dynamic weight redistribution |
| **Authentication** | Client-side trust gaps and unverified Google email login | Server-verified Firebase Google Auth (`check_revoked=True`), `HS256` JWT dependency (`get_current_user`), and auto-renewal |
| **Data & File Security** | Shared history and arbitrary filesystem `/open-resume` path risk | User-isolated MongoDB queries (`userId`), private MongoDB GridFS storage, `10 MB` streaming upload guard, and `Cache-Control: no-store` headers |
| **Document Processing** | Basic DOCX paragraph extraction | DOCX tables + paragraphs extraction, magic-byte validation, and academic/student-friendly resume validation |
| **AI Feedback & Chat** | Unbounded prompt calls without structured metric grounding | PII redaction, `<untrusted_resume_data>` delimiters, `standard`/`deep` modes, reasoning budget guard, deterministic fallback, and GFM table support |
| **Reporting & UX** | No PDF export; static template styling | ReportLab in-memory A4 PDF exports, exact fractional weights, forest-green editorial design system, light/dark modes, and WebGL backgrounds |

---

## System Architecture

```mermaid
flowchart TD
    U["Recruiter / User Browser"] --> FE["Next.js 15.5.31 Static Export (App Router)"]
    FE <-->|Google Sign-In Popup & ID Token| FB["Firebase Authentication SDK"]
    FE <-->|HTTPS + Bearer HS256 JWT| API["FastAPI Backend (Uvicorn)"]

    API --> AUTH["JWT Verification (PyJWT) & Firebase Admin SDK"]
    API --> LIM["Sliding-Window Rate Limiter & Security Headers"]
    API --> PARSE["Document Parser (PyMuPDF, python-docx, UTF-8 TXT)"]
    PARSE --> VAL["Structure Validation"]
    VAL --> MATCH["matcher.py: Curated Skills + TF-IDF Similarity + Experience Fit"]
    VAL --> BASE["Experimental Baseline: model.pkl + vectorizer.pkl"]
    MATCH --> LLM["OpenRouter AI Feedback & Chat (PII-Redacted)"]
    MATCH --> PDF["report_service.py: In-Memory ReportLab A4 PDF"]

    API <--> MDB["MongoDB Atlas (users & resume_analysis)"]
    API <--> GFS["MongoDB GridFS (Private Uploaded Resumes)"]
```

---

## Complete Technology Stack

The table below distinguishes **exact pinned versions**, **lockfile-locked ranges** (`npm ci` via `frontend/package-lock.json`), and **unpinned backend packages** (`backend/requirements.txt`, where `pip install -r requirements.txt` installs the latest compatible PyPI releases at Render build time):

| Layer | Technologies, Specs & Locally Verified Versions |
| :--- | :--- |
| **Frontend Framework** | Exact pin: Next.js `15.5.31` (`output: "export"`, `trailingSlash: true`). Lockfile-locked (`npm ci`): React `19.3.1` (`^19.0.0`), TypeScript `5.9.3` (`^5`), Tailwind CSS `4.3.5` (`^4.3.0`), PostCSS `8.5.35` (`$postcss` override) |
| **UI, Icons & Backgrounds** | Lockfile-locked (`npm ci`): `lucide-react` `0.525.0`, `react-icons` `5.7.0`, `react-markdown` `10.1.0`, `remark-gfm` `4.0.1`; third-party React Bits WebGL2 components (`Grainient`, `Aurora`, `Silk` — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)) |
| **Frontend Runtime** | Render recommended config: Node.js `24.24.0` LTS (via `NODE_VERSION`); locally tested on Node.js `v26.4.0` Active LTS |
| **Backend API Framework** | Python `3.12.6` (local verified; set `PYTHON_VERSION=3.12.6` on Render); unpinned in `requirements.txt`: `fastapi` (tested `0.115.6`), `uvicorn` (tested `0.34.0`), `pydantic` (tested `2.12.5`) |
| **Document Parsing & PDF** | Unpinned in `requirements.txt`: `PyMuPDF` (tested `1.27.2`), `python-docx` (tested `1.2.0`), `reportlab` (tested `5.1.1`) |
| **Pinned ML Stack** | Exact pins (`==`) in `requirements.txt`: `scikit-learn==1.7.2`, `numpy==2.3.2`, `scipy==1.16.1`, `joblib==1.5.2` (guarantees Render build compatibility with `model.pkl` & `vectorizer.pkl`) |
| **Generative AI** | Unpinned in `requirements.txt`: `openai` Python SDK (tested `2.36.0`) targeting OpenRouter (`openrouter/auto` default) |
| **Auth & Security** | Lockfile-locked client: `firebase` `13.5.1`; unpinned backend: `firebase-admin` (tested `7.8.0`), `PyJWT` (tested `2.15.1`), `werkzeug` |
| **Database & Storage** | MongoDB Atlas + GridFS; unpinned backend: `pymongo` (tested `4.17.0`), `certifi` |
| **Testing & Linting** | Unpinned backend: `pytest` (23 regression tests), `httpx`; exact ESLint config pin: `eslint-config-next@15.5.31` (`eslint@9.39.5` via lockfile), `tsc --noEmit` |
| **Hosting** | Render Static Site (Frontend) + Render Web Service (Backend) |

> **Dependency Version Note:** Only `next`, `eslint-config-next` (plus `package-lock.json` resolutions under `npm ci`), and `scikit-learn`, `numpy`, `scipy`, `joblib` are strictly fixed across environments. Unpinned packages in `backend/requirements.txt` are not guaranteed to match locally tested versions when Render rebuilds from PyPI unless explicitly pinned.

---

## Application Workflow

1. **Authenticate:** Users register/sign in with email & password or click **Continue with Google** via Firebase Authentication, receiving a signed application `HS256` JWT.
2. **Upload & Configure:** From `/dashboard`, upload a PDF, DOCX, or TXT resume (drag-and-drop or file picker, max `10 MB`), paste the target job description, and select **Standard** or **Deep** analysis mode.
3. **Screen & Persist:** FastAPI validates the document, computes deterministic compatibility metrics + baseline ML predictions, generates PII-redacted OpenRouter feedback (or deterministic fallback), saves the file to MongoDB GridFS, and inserts the user-scoped record into `resume_analysis`.
4. **Inspect Results:** `/results` displays the circular compatibility ring, exact submetric weights, matched/missing skill chips, Markdown feedback, expandable methodology details, document inspection tabs, legacy baseline box, and **Download PDF Report**.
5. **Converse & Archive:** Ask follow-up questions in the **ResiLens Assistant** drawer grounded in the active analysis, or revisit, filter, sort, open original resumes, download PDFs, and delete records in `/history`.

---

## Resume Processing Pipeline

1. **Upload Guard (`_read_bounded_upload`, `_validate_upload_content`):** Streams multipart uploads in `64 KB` chunks, rejecting payloads over `10 MB` (`413 Payload Too Large`) before full memory buffering, permitting only `.pdf`, `.docx`, and `.txt` extensions, and inspecting file signatures (`%PDF-`, `PK\x03\x04`, and absence of null bytes for `.txt`).
2. **Text Extraction (`extract_resume_text`):**
   - **PDF:** Iterates all pages using `fitz.open(...)`.
   - **DOCX:** Extracts both document paragraphs and table cells (`doc.paragraphs` and deduplicated row cells from `doc.tables`).
   - **TXT:** Decodes UTF-8 safely (`errors="ignore"`).
3. **Resume Structure Validation (`validate_resume_structure`):** Checks minimum character count (`>= 80`) and scans for positive resume indicators (`experience`, `education`, `skills`, `project`, `internship`, `developer`, `engineer`, etc.) alongside non-resume indicators (`assignment`, `chapter`, `lecture`, `question bank`, `semester`, etc.). Student resumes mentioning academic terms are accepted when at least 4 positive resume signals are present (`invalid_signals >= 4 and positive_signals < 4` rejects non-resumes cleanly without creating a MongoDB record).

---

## Intelligent Resume-to-Job-Description Matching

Implemented deterministically in [`backend/matcher.py`](backend/matcher.py) without modifying the legacy pickled artifacts:

- **Curated Technical Skill Taxonomy:** Uses `73` pre-compiled boundary-aware regex patterns across programming languages, frontend/mobile frameworks, backend/APIs, databases/messaging, cloud/DevOps, ML/AI/data science, and developer tools.
- **Disambiguation & Word Boundaries:** Prevents substring collisions such as matching `JavaScript` as `Java`, `C++`/`C#` as `C`, `React Native` as `React`, or `GitHub`/`GitHub Actions` as `Git`. Supports common aliases (e.g., `k8s` → `Kubernetes`, `sklearn` → `scikit-learn`, `postgres` → `PostgreSQL`, `llm` → `LLM`).
- **Required vs. Preferred Skill Priority (`extract_jd_skills_by_priority`):** Scans JD section headings and lines for markers such as `preferred`, `nice to have`, `bonus`, `optional`, or `good to have` vs. `required`/`must have` cues.
  - When both required and preferred JD skills are detected:
    $$\text{SkillsMatch} = \left(0.80 \times \frac{|\text{MatchedRequired}|}{|\text{RequiredJD}|} + 0.20 \times \frac{|\text{MatchedPreferred}|}{|\text{PreferredJD}|}\right) \times 100$$
  - Otherwise, if any JD skills exist: $\text{SkillsMatch} = \frac{|\text{MatchedSkills}|}{|\text{AllJDSkills}|} \times 100$.
  - If zero taxonomy skills are found in the JD, `skillsMatch` returns `None` (`Unavailable`).
- **TF-IDF Textual Similarity (`compute_textual_similarity`):** Fits an isolated per-request `TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=3000)` on `[resume_text, jd_text]` and computes clipped cosine similarity scaled to `0–100%` (returns `None` on insufficient text or empty vocabulary).
- **Experience Fit (`compute_experience_fit`):** Extracts explicit numeric year requirements from the JD (`_EXPERIENCE_YEARS_RE`) and compares them against explicit years (`_EXPERIENCE_YEARS_RE`) or merged non-overlapping date intervals (`_DATE_RANGE_RE`, e.g., `2021 - Present`) in the resume:
  $$\text{ExperienceFit} = \min\left(\frac{\text{ResumeYears}}{\text{JDYears}}, 1.0\right) \times 100$$
  When either side lacks explicit comparable evidence, `experienceFit` returns `None` (`Unavailable`) rather than assuming `0` years.

> **Taxonomy Scope Note:** Skill matching relies on curated patterns and regex boundaries; domain-specific niche tools or unconventional abbreviations may not be detected. TF-IDF similarity captures lexical overlap rather than deep semantic equivalence.

---

## ML Classification Pipeline

ResiLens AI preserves the original baseline pipeline (`backend/train_model.py`) cleanly separated from job-description matching:

- **Artifacts:** `backend/model.pkl` (`LogisticRegression(max_iter=1000)`) and `backend/vectorizer.pkl` (`TfidfVectorizer(stop_words="english", max_features=5000)` yielding `339` learned features).
- **Training Corpus:** `60` bundled `.txt` samples in `backend/data/` (`30` shortlisted, `30` rejected), split `80% / 20%` (`random_state=42`).
- **Runtime Inference (`predict_resume_ml`):** Transforms incoming resume text and computes raw class-1 probability without artificial inflation:
  - `modelProbability = round(shortlisted_prob * 100, 1)`
  - `modelPrediction = "Shortlisted" if shortlisted_prob >= 0.50 else "Rejected"`
- **UI & Report Separation:** Displayed exclusively under **Legacy ML Classifier — Experimental Baseline** with explicit disclosure that it was trained on 60 samples, its output is uncalibrated, and it does not contribute to `overallScore`.

---

## Explainable Matching and Scoring Methodology

The deterministic compatibility indicator (`overallScore`) combines only the metrics that have sufficient evidence:

- **Base Heuristic Weights:**
  - `skillsMatch`: **50%** (`0.50`)
  - `textualSimilarity`: **30%** (`0.30`)
  - `experienceFit`: **20%** (`0.20`)

- **Dynamic Weight Redistribution:**
  When any metric is `Unavailable` (`None`), its base weight is set to `0%`, and active weights are normalized proportionally across available components (`norm_w = base_w / active_weight_sum`):
  $$\text{OverallScore} = \text{round}\left(\sum_{i \in \text{Available}} \left(\text{Score}_i \times \frac{w_i}{\sum_{j \in \text{Available}} w_j}\right),\, 1\right)$$

  **Example (Skills + Textual Similarity available; Experience Fit unavailable):**
  - $\text{ActiveWeightSum} = 0.50 + 0.30 = 0.80$
  - Effective **Skills Weight**: `0.50 / 0.80 = 62.5%`
  - Effective **Similarity Weight**: `0.30 / 0.80 = 37.5%`
  - Effective **Experience Weight**: `0%`

  Both the Results page and A4 PDF report render exact fractional percentages (`62.5%`, `37.5%`, `0%`) so weights always sum cleanly to `100%`.

---

## Standard and Deep Analysis Modes

| Mode | Prompt Scope (`get_ai_feedback`) | Token Cap | Deterministic Fallback (`_build_fallback_feedback`) |
| :--- | :--- | :--- | :--- |
| **`standard`** | Concise Markdown feedback (~140–220 words): key strengths, skill gaps, experience evidence, and human-review items | `1000` tokens | Overall score, matched skills, missing skills, experience evidence, and human-review disclaimer |
| **`deep`** | Detailed evidence-based Markdown (~300–500 words): Strengths & Evidence, Skill Gaps & Risks, Experience Evaluation, and Technical Interview Questions | `1800` tokens | Same deterministic metrics plus explicit technical screening & gap-review guidance |

Both modes redact candidate PII (`redact_pii_for_ai`: emails, phones, URLs, `@handles`), isolate candidate/JD inputs inside `<untrusted_resume_data>` and `<untrusted_jd_data>` delimiters, pass authoritative metrics (`matchedSkillCount`, `missingSkillCount`, `totalDetectedJdSkills`, `effectiveWeights`), and mark `feedbackSource` transparently (`"ai"` vs `"fallback"`).

---

## OpenRouter AI-Powered Recruiter Assistant

- **Backend Endpoint:** `POST /chat` (`rate_limiter`: `30` requests / `60s` per `userId`).
- **Server-Side Ownership Context:** If `analysisId` is provided, [`backend/main.py`](backend/main.py) queries `resume_analysis` scoped to `{"_id": oid, "userId": current_user["id"]}` (returning `404` for inaccessible/cross-user records) rather than trusting client-supplied resume fields.
- **Factual Consistency Guard (`_verify_chat_skill_counts`):** Injects authoritative metric counts into the system prompt and inspects generated replies for mismatched `X of Y skills` claims, appending a *Verified Backend Metrics* footer whenever a model misstates counts.
- **OpenRouter Integration (`_call_openrouter_chat`):** Uses the OpenAI Python SDK targeting `https://openrouter.ai/api/v1` with configurable `OPENROUTER_MODEL` (default `openrouter/auto`), `OPENROUTER_TIMEOUT_SECONDS` (default `25s`), bounded `max_retries=1`, `extra_body={"reasoning": {"effort": "low"}}` so reasoning models do not exhaust token budgets before producing final text, and sanitized exception handling (`429`/`401`/`503`/`504`).
- **Safe Markdown Rendering (`MarkdownContent.tsx`):** Uses `react-markdown` with `remark-gfm` (`<table>` wrapped in `overflow-x-auto`), disables raw HTML rendering, and restricts links to `https://`, `http://`, and `mailto:`.

---

## Firebase Google Authentication

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Next.js Client (Firebase SDK)
    participant FB as Firebase Auth
    participant BE as FastAPI Backend (Firebase Admin)
    participant DB as MongoDB Atlas (users)

    U->>FE: Click "Continue with Google"
    FE->>FB: signInWithPopup (GoogleAuthProvider, select_account)
    FB-->>FE: Verified Google ID Token
    FE->>BE: POST /google-login { idToken }
    BE->>FB: verify_id_token(idToken, check_revoked=True)
    FB-->>BE: Decoded UID, Email, EmailVerified, Provider
    BE->>DB: Find or create Google user by firebaseUid / verified email
    BE-->>FE: Application HS256 JWT + UserResponse
```

- **Server-Side Checks (`backend/firebase_auth.py`):** Validates token signature, expiration, `aud == FIREBASE_PROJECT_ID`, `iss == https://securetoken.google.com/{project_id}`, `sign_in_provider == "google.com"`, `email_verified is True`, and rejects revoked (`401`) or disabled (`403`) accounts.
- **Safe Account Linking:** Password-registered (`authProvider: "email"`) accounts are never auto-merged solely by matching email (`409 Conflict` prompts password sign-in). Legacy Google accounts without a `firebaseUid` migrate safely only when `authProvider == "google"`.
- **Automatic JWT Renewal (`frontend/app/lib/api.ts`):** When an application JWT approaches expiry (`isJwtExpiredOrExpiring`) or receives `401`, Google-signed-in sessions force-refresh the Firebase ID token once via a shared `activeRenewalPromise` and exchange it at `POST /google-login`. Unsafe mutations (`POST`/`DELETE`) are never auto-replayed after an ambiguous `401`—the user receives a refreshed-session message instead.
- **Clean Logout & Account Switching:** `logoutSession()` runs `signOutFirebase()`, wipes tokens/results from `localStorage`/`sessionStorage`, and `GoogleAuthProvider` sets `prompt: "select_account"`.

---

## JWT Authentication and Authorization

- **Signing & Validation (`backend/auth.py`):** Signs tokens with `HS256` using `JWT_SECRET_KEY` (enforces minimum `16` characters; no insecure hardcoded default secret) and configurable expiration (`JWT_EXPIRE_HOURS`, clamped `1` to `168` hours, default `24`).
- **Required Claims:** Enforces `sub`, `exp`, and `iat` on every decode (`decode_access_token`).
- **Reusable Dependency (`get_current_user`):** Extracts the Bearer token, decodes claims, verifies the user record still exists in MongoDB `users`, and attaches the canonical user object to protected routes (`/me`, `/analyze`, `/history`, `/stats`, `/analyses/*`, `/chat`).
- **Password Security:** Email signup validates names (`>= 2` chars), normalizes lowercase emails, requires `>= 8` char passwords, hashes with `werkzeug.security.generate_password_hash`, and never returns password hashes in API responses.

---

## MongoDB Atlas and GridFS Storage

- **Database:** `resilens_ai` accessed via `pymongo.MongoClient` with `certifi` TLS CA verification.
- **Collections & Indexes (`ensure_indexes`):**
  - `users`: Unique index on `email`, sparse unique index on `firebaseUid`. Password/Google accounts store `name`, `email`, `authProvider`, `joinedAt`, `createdAt`, `picture`, and `firebaseUid` (Google) or salted `password` hash (Email).
  - `resume_analysis`: Compound index `[("userId", ASCENDING), ("_id", DESCENDING)]` for fast per-user history sorting. Stores ownership ID, sanitized filename, metrics, skill lists, `scoreBreakdown`, feedback metadata, truncated preview (`4000` chars), job description, `analysisMode`, and `gridfsFileId`.
- **Private GridFS Bucket (`fs.files` / `fs.chunks`):** Persists original PDF/DOCX/TXT bytes with server-generated `{uuid}_{safe_filename}` names and `userId` metadata, enabling durable resume retrieval across ephemeral Render container restarts.

---

## User-Specific Analysis History and Data Isolation

- **Ownership Enforcement:** Every query (`find`, `find_one`, `delete_one`) filters strictly on `"userId": current_user["id"]`.
- **Legacy Pre-Upgrade Records:** Historical database records created without a `userId` field are excluded from user queries and return `404` on `/analyses/{id}/resume`, `/analyses/{id}/report`, `DELETE /analyses/{id}`, and `/chat`.
- **History Management (`/history`):** Supports client-side search by filename, filtering (`All`, `JD-Matched`, `Legacy`, `Standard`, `Deep`), sorting (`Newest`, `Oldest`, `Highest compatibility`), viewing saved evaluations on `/results`, streaming original resumes via protected Blob fetch (`/analyses/{id}/resume`), downloading PDF reports, and deleting owned analyses + GridFS files (`DELETE /analyses/{id}`).
- **Dynamic Dashboard Stats (`/stats`):** Computes `totalAnalyses`, `shortlistedCount`, `rejectedCount`, `shortlistRate`, `averageCompatibility`, `averageConfidence`, and `recentAnalyses` exclusively from the authenticated user's stored records.

---

## Professional Downloadable PDF Reports

Implemented in [`backend/report_service.py`](backend/report_service.py) using **ReportLab**:

- **Endpoint:** `GET /analyses/{analysis_id}/report` returns `application/pdf` generated purely in memory via `io.BytesIO` from the saved MongoDB record (never triggers new OpenRouter requests or accepts client-submitted scores/paths).
- **Safe Filenames & Headers:** Sanitizes output filenames (`ResiLens_Analysis_<stem>.pdf` via `sanitize_report_filename`), exposes `Content-Disposition` in CORS (`expose_headers=["Content-Disposition"]`), and attaches `Cache-Control: no-store, no-cache, must-revalidate, private`.
- **Report Layout & Content:**
  - Dark forest-green banner (`ResiLens.AI`) on Page 1 with analysis metadata table, plus compact running headers and `Page X of Y` footers on all pages.
  - Drawn vector circular compatibility gauge (`_build_circular_gauge`), proportional horizontal metric bars (`_build_metric_bar`), exact decimal score weights, experience assessment, two-column matched/missing skill counts & tags, Markdown-formatted AI feedback flowables, separated **Legacy ML Classifier — Experimental Baseline** panel, full target job description, methodology limitations, and Human-Review Disclaimer callout.
  - Clearly distinguishes legacy records without fabricating missing JD metrics.

---

## Light and Dark Themes

- **Editorial Design System:** Styled around warm ivory (`#FBFBF8`), soft stone, deep forest green (`#176B47`), and luminous emerald (`#50E3A4`) surfaces across Light and Dark themes.
- **Zero-Flash Hydration (`frontend/app/layout.tsx` & `ThemeProvider.tsx`):** Reads `localStorage` (`resilens-theme`: `"light"`, `"dark"`, or `"system"`) via a blocking `<Script strategy="beforeInteractive">` script before React hydration, syncing CSS variables and `<html class="dark">` seamlessly across pages, charts, modals, Markdown tables, and the chatbot.
- **Typography:** Uses Google Fonts via `next/font/google`: **Cormorant Garamond** (display titles & wordmark), **Outfit** (UI copy), and **JetBrains Mono** (metrics, percentages, document previews).

---

## React Bits Animated Backgrounds

Integrated native WebGL2 GLSL shader backgrounds inside `frontend/app/components/backgrounds/`:

- **Landing Light Mode ([`Grainient.jsx`](frontend/app/components/backgrounds/Grainient.jsx)):** Interactive flowing ivory, mint, sage, and emerald silk-grain gradient rendered exclusively when Light theme is active.
- **Landing Dark Mode ([`Aurora.jsx`](frontend/app/components/backgrounds/Aurora.jsx)):** Multi-layer emerald and teal aurora wave illumination over deep forest charcoal gradients rendered exclusively when Dark theme is active.
- **Authentication Branding Panel ([`Silk.jsx`](frontend/app/components/backgrounds/Silk.jsx)):** Luxury flowing emerald silk backdrop behind the editorial quote on `/login`.
- **Performance & Accessibility Guards (`LandingBackground.tsx`, `AuthBackground.tsx`):**
  - Mounts only one active WebGL2 canvas per route.
  - Auto-pauses when outside the viewport (`IntersectionObserver`) or when browser tabs are hidden (`visibilitychange`), cleans up WebGL programs/buffers on unmount, and handles WebGL2 unavailability/context loss with CSS gradient fallbacks.
  - Honors `prefers-reduced-motion`, disables pointer interactions on coarse touch screens and low-core devices (`hardwareConcurrency <= 2`), and provides an accessible **Pause / Play** button persisted via `resilens-motion-paused`.

---

## Responsive User Interface

- **Shared Application Shell ([`AppShell.tsx`](frontend/app/components/AppShell.tsx)):** Collapsible desktop sidebar (`resilens-sidebar-collapsed`), active route highlight, theme switcher, user initials/avatar account card, logout control, and accessible slide-over mobile drawer (`Escape`-dismissible).
- **Protected & Static Routes (`next.config.ts` with `trailingSlash: true`):** Exports static routes for `/` (Landing), `/login/`, `/dashboard/`, `/results/`, `/history/`, `/profile/`, and `/404/`, tested at `1440px` desktop and `375px` mobile widths with zero horizontal overflow.

---

## Repository Folder Structure

```text
ResiLens-AI/
├── backend/
│   ├── data/                               # 60 bundled baseline training samples (30 shortlisted, 30 rejected)
│   ├── tests/
│   │   ├── test_firebase_auth.py           # Firebase token verification, migration & JWT renewal (4 tests)
│   │   ├── test_phase2_security_and_auth.py# JWT, isolation, upload & Google auth checks (6 tests)
│   │   ├── test_phase3_matching_and_ai.py  # Skills, boundaries, TF-IDF, DOCX & OpenRouter checks (9 tests)
│   │   └── test_phase5_reports_and_consistency.py # PDF generation, cache headers & chat checks (4 tests)
│   ├── .env.example                        # Safe backend environment template
│   ├── auth.py                             # HS256 JWT helpers & in-memory RateLimiter
│   ├── firebase_auth.py                    # Firebase Admin token verification & claim enforcement
│   ├── main.py                             # FastAPI endpoints, GridFS, OpenRouter & cache middleware
│   ├── matcher.py                          # Deterministic skills taxonomy, TF-IDF similarity, experience & PII redaction
│   ├── models.py                           # Pydantic v2 request/response schemas
│   ├── report_service.py                   # ReportLab A4 PDF generator
│   ├── train_model.py                      # Legacy Logistic Regression training script
│   ├── model.pkl                           # Pre-trained experimental Logistic Regression baseline
│   ├── vectorizer.pkl                      # Pre-fitted TF-IDF baseline vectorizer
│   └── requirements.txt                    # UTF-8 Python dependencies with pinned ML versions
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── backgrounds/                # Grainient, Aurora, Silk + LandingBackground & AuthBackground
│   │   │   ├── AppShell.tsx                # Collapsible sidebar, mobile drawer, theme toggle & logout
│   │   │   ├── MarkdownContent.tsx         # Sanitized react-markdown + remark-gfm renderer
│   │   │   ├── RecruiterAssistantChatbot.tsx
│   │   │   └── ThemeProvider.tsx
│   │   ├── dashboard/page.tsx              # Stats KPIs, recent history & drag-and-drop resume screening
│   │   ├── history/page.tsx                # Search, filter, sort, view, GridFS resume, PDF export & delete
│   │   ├── lib/
│   │   │   ├── api.ts                      # Centralized fetch, JWT auto-renewal & PDF blob downloader
│   │   │   ├── auth.ts                     # Session storage helpers & logout cleanup
│   │   │   └── firebase.ts                 # Modular Firebase Web Auth initialization
│   │   ├── login/page.tsx                  # Email signup/login & Continue with Google
│   │   ├── profile/page.tsx                # Authenticated profile, account stats & appearance settings
│   │   ├── results/page.tsx                # Compatibility score breakdown, skills, feedback, PDF & baseline card
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                        # Public landing page
│   ├── .env.local.example                  # Safe frontend environment template
│   ├── .gitignore
│   ├── eslint.config.mjs                   # ESLint 9 + Next 15 FlatCompat configuration
│   ├── next.config.ts                      # Static export (`output: "export"`, `trailingSlash: true`)
│   ├── package.json
│   └── package-lock.json
├── .gitignore
├── LICENSE                                 # MIT License (Copyright (c) 2026 Aradhya Sharma)
├── THIRD_PARTY_NOTICES.md                  # Verbatim third-party licenses (React Bits MIT + Commons Clause)
└── README.md
```

---

## Local Installation

### Prerequisites

- **Python** `3.12.6` (or compatible Python `3.12+` matching pickled ML artifact compatibility)
- **Node.js** `24.24.0` LTS (or Active LTS `26.x`) and `npm`
- **MongoDB Atlas** connection URI
- **Firebase** project with Google Sign-In enabled + Admin Service Account JSON (stored outside the repository)
- **OpenRouter** API key

### 1. Clone the Repository

```bash
git clone https://github.com/aradhyasharma07/ResiLens-AI.git
cd ResiLens-AI
```

### 2. Backend Setup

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

Create `backend/.env` from `backend/.env.example` (keep all credentials private), then start the FastAPI server from `backend/`:

```bash
python -m uvicorn main:app --reload --port 8000
```

Local Swagger API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 3. Frontend Setup

```bash
cd frontend
npm ci
```

Create `frontend/.env.local` from `frontend/.env.local.example`, then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Windows Ampersand (`&`) Path Workaround:** If the repository path on Windows contains `&` (for example, `S&UL PROJECT`), `cmd.exe`-based `npm` / `npx` wrappers can split the command path. Invoke Next.js and TypeScript directly with Node inside `frontend/`:
> ```powershell
> node .\node_modules\next\dist\bin\next dev --turbopack
> node .\node_modules\next\dist\bin\next build
> node .\node_modules\next\dist\bin\next lint
> node .\node_modules\typescript\bin\tsc --noEmit
> ```

---

## Environment Variable Configuration

### Backend (`backend/.env` — see `backend/.env.example`)

| Variable | Required | Example Placeholder / Description |
| :--- | :--- | :--- |
| `MONGO_URI` | Yes | `your_mongodb_atlas_connection_uri` |
| `OPENROUTER_API_KEY` | Yes | `your_openrouter_api_key` |
| `JWT_SECRET_KEY` | Yes | `your_random_32_plus_char_jwt_secret` (minimum 16 characters; no insecure fallback) |
| `ALLOWED_ORIGINS` | Yes | `http://localhost:3000,https://resilens-ai-frontend.onrender.com` |
| `JWT_EXPIRE_HOURS` | No | `24` (clamped between `1` and `168` hours) |
| `FIREBASE_PROJECT_ID` | Yes (Google Auth) | `your_firebase_project_id` |
| `GOOGLE_APPLICATION_CREDENTIALS` | Yes (Google Auth) | `/path/to/firebase-admin.json` (on Render: `/etc/secrets/firebase-admin.json`) |
| `OPENROUTER_MODEL` | No | `openrouter/auto` |
| `OPENROUTER_TIMEOUT_SECONDS` | No | `25` |
| `OPENROUTER_SITE_URL` | No | `https://resilens-ai-frontend.onrender.com` |

### Frontend (`frontend/.env.local` — see `frontend/.env.local.example`)

| Variable | Required | Example Placeholder / Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:8000` (production: `https://resilens-ai-backend.onrender.com`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Yes | `your_firebase_web_api_key` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Yes | `your_project.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Yes | `your_firebase_project_id` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Yes | `your_project.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Yes | `your_messaging_sender_id` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Yes | `your_firebase_app_id` |

Never expose service account JSON files or backend secrets via `NEXT_PUBLIC_*` variables.

---

## API Endpoint Documentation

All authenticated endpoints require `Authorization: Bearer <jwt>`, filter records by `current_user["id"]`, and return `Cache-Control: no-store, no-cache, must-revalidate, private`.

| Method | Endpoint | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | — | Reports API readiness, MongoDB ping status, and ML artifact status. |
| `POST` | `/signup` | Public | `10 / 60s` (IP) | Creates an email/password account and issues an `HS256` JWT. |
| `POST` | `/login` | Public | `15 / 60s` (IP) | Authenticates email/password credentials and returns a JWT. |
| `POST` | `/google-login` | Public | `20 / 60s` (IP) | Verifies a Firebase `idToken` (`check_revoked=True`) and issues a JWT. |
| `GET` | `/me` | Bearer | — | Returns sanitized `UserResponse` for the current user. |
| `POST` | `/analyze` | Bearer | `20 / 60s` (User) | Uploads `.pdf`/`.docx`/`.txt` + `job_description` + `analysis_mode` (`standard`/`deep`), stores file in GridFS, saves & returns analysis metrics. |
| `GET` | `/history` | Bearer | — | Lists up to `100` recent analysis records owned by the authenticated user. |
| `GET` | `/stats` | Bearer | — | Computes user-specific counts, average compatibility, baseline counts, and 5 recent analyses. |
| `GET` | `/analyses/{analysis_id}/resume` | Bearer | — | Streams the original resume file from private GridFS (`404` on unowned/legacy/missing IDs). |
| `GET` | `/analyses/{analysis_id}/report` | Bearer | — | Generates and streams an in-memory A4 PDF report (`application/pdf`). |
| `DELETE` | `/analyses/{analysis_id}` | Bearer | — | Deletes an owned analysis record and its linked GridFS file. |
| `POST` | `/chat` | Bearer | `30 / 60s` (User) | Runs OpenRouter recruiter chat with server-verified `analysisId` metrics and skill-count check. |

---

## Testing and Verification

### Backend Automated Suite (`23` Tests)

All backend tests run offline using isolated synthetic resumes/job descriptions and mocked MongoDB, Firebase Admin, and OpenRouter clients:

```bash
python -m py_compile backend/main.py backend/report_service.py backend/models.py backend/auth.py backend/firebase_auth.py backend/matcher.py
python -m pytest backend/tests/ -v
```

Test coverage across the 4 suites:
- [`backend/tests/test_firebase_auth.py`](backend/tests/test_firebase_auth.py) (`4` tests): valid Google login, user reuse, JWT renewal, legacy Google user migration, revoked/disabled/wrong-project token rejection, provider conflict safety.
- [`backend/tests/test_phase2_security_and_auth.py`](backend/tests/test_phase2_security_and_auth.py) (`6` tests): `/health`, signup/login/`/me`, JWT validation, cross-user & legacy isolation, path-traversal prevention, upload bounds & PDF/DOCX/TXT extraction.
- [`backend/tests/test_phase3_matching_and_ai.py`](backend/tests/test_phase3_matching_and_ai.py) (`9` tests): relevant vs. irrelevant resumes, skill boundaries (`Java` vs. `JavaScript`, `C` vs. `C++`), dynamic weight redistribution, empty vocabulary safety, uninflated baseline probability, DOCX table parsing, PII redaction, OpenRouter fallback/timeout/empty-reasoning handling, chatbot ownership checks.
- [`backend/tests/test_phase5_reports_and_consistency.py`](backend/tests/test_phase5_reports_and_consistency.py) (`4` tests): fractional weight formatting, filename sanitization, PDF security/ownership/`Cache-Control: no-store` headers, multi-page & legacy PDFs, chatbot metric consistency.

### Frontend Dependency, Type, Lint & Build Checks

Run inside `frontend/` (do not run `next build` concurrently with `next dev`):

```bash
npm ls postcss
npm audit
npm audit --omit=dev
npx tsc --noEmit
npm run lint
npm run build
```

---

## Render Deployment

### 1. Backend Web Service (`https://resilens-ai-backend.onrender.com`)

| Setting | Configuration |
| :--- | :--- |
| Service Type | Web Service (Python) |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/health` |
| Secret File | Upload Firebase service account JSON as `firebase-admin.json` (mounted at `/etc/secrets/firebase-admin.json`) |

Required environment variables: `PYTHON_VERSION=3.12.6`, `MONGO_URI`, `OPENROUTER_API_KEY`, `JWT_SECRET_KEY`, `JWT_EXPIRE_HOURS=24`, `ALLOWED_ORIGINS=https://resilens-ai-frontend.onrender.com`, `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS=/etc/secrets/firebase-admin.json`. Ensure MongoDB Atlas Network Access permits Render outbound connections.

### 2. Frontend Static Site (`https://resilens-ai-frontend.onrender.com`)

| Setting | Configuration |
| :--- | :--- |
| Service Type | Static Site |
| Root Directory | `frontend` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `out` |

Required environment variables: `NODE_VERSION=24.24.0`, `NEXT_PUBLIC_API_URL=https://resilens-ai-backend.onrender.com`, and all `NEXT_PUBLIC_FIREBASE_*` web config values. Register `resilens-ai-frontend.onrender.com` under **Firebase Console → Authentication → Settings → Authorized domains**. Direct URL visits and refreshes (`/dashboard`, `/results`, `/history`, `/profile`, `/login`) resolve natively via `trailingSlash: true`.

---

## Security and Privacy Considerations

- **No Insecure Secret Fallbacks:** Missing `JWT_SECRET_KEY` (<16 chars) or Firebase credentials fail closed (`500`/`503`) instead of accepting unsigned tokens.
- **No Unauthenticated Cache Leakage:** Sensitive API and binary file/PDF routes set `Cache-Control: no-store, no-cache, must-revalidate, private`, `Pragma: no-cache`, and `X-Content-Type-Options: nosniff`.
- **PII Minimization & Prompt Safety:** Candidate emails, phone numbers, URLs, and `@handles` are scrubbed before OpenRouter API calls (`redact_pii_for_ai`), and untrusted text is wrapped in data tags to resist prompt injection.
- **Diagnostic Privacy:** Server logs for OpenRouter errors record only HTTP status category and exception class names—never API keys, tokens, or resume text.

---

## Known Limitations

- **Token Revocation Window:** Revoking a Firebase account blocks future `/google-login` token exchanges immediately (`check_revoked=True`), whereas already-issued application `HS256` JWTs remain valid until their `JWT_EXPIRE_HOURS` expiration (`24h` default) because there is no server-side JWT blocklist.
- **Taxonomy & Lexical Matching Scope:** Skill matching depends on curated regex rules (`73` skills) and TF-IDF cosine similarity reflects lexical overlap rather than deep semantic understanding.
- **In-Memory Rate Limiter:** Rate-limit buckets are tracked per worker instance rather than shared across distributed replicas.
- **Experimental ML Baseline:** The bundled Logistic Regression classifier (`model.pkl`) was trained on `60` sample text files and produces uncalibrated scores unsuitable for automated hiring decisions.
- **Live Production Acceptance Pending:** Although automated offline regression tests (`23` backend tests), Next.js `15.5.31` static builds, `npm audit` (`0` vulnerabilities), and headless browser smoke checks passed locally and Render deployment succeeded, full end-to-end live acceptance testing on the hosted Render URLs remains pending.

---

## Future Improvements

- Add semantic embedding similarity alongside TF-IDF lexical matching and expand domain-specific skill taxonomies.
- Introduce a Redis-backed JWT revocation list and distributed rate limiter for multi-worker horizontal scaling.
- Conduct full live production acceptance testing across Google Sign-In, Atlas GridFS persistence, OpenRouter latency, and PDF downloads on Render.
- Curate an evaluated, bias-audited dataset before replacing or retraining the experimental baseline classifier.

---

## Author

**Aradhya Sharma**

- GitHub: [@aradhyasharma07](https://github.com/aradhyasharma07)
- Repository: [https://github.com/aradhyasharma07/ResiLens-AI](https://github.com/aradhyasharma07/ResiLens-AI)

---

## License

ResiLens AI original source code authored by Aradhya Sharma is licensed under the [MIT License](LICENSE) (`Copyright (c) 2026 Aradhya Sharma`).

Third-party components, libraries, and fonts remain governed strictly by their respective upstream licenses and are **not** relicensed under ResiLens AI's MIT License. Full upstream license texts, copyright notices, disclaimers, and component attributions are preserved in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

### Summary of Third-Party Governance

- **React Bits WebGL Components (`Grainient`, `Aurora`, `Silk`):** The shader background files under `frontend/app/components/backgrounds/` (`Grainient.{jsx,css}`, `Aurora.{jsx,css}`, `Silk.{jsx,css}`) originate from [React Bits](https://reactbits.dev/) ([`DavidHDev/react-bits`](https://github.com/DavidHDev/react-bits)) and are governed by React Bits' **MIT + Commons Clause License Condition v1.0** (`Copyright (c) 2026 David Haz`, permitting application/website use with attribution while prohibiting standalone component resale, sublicensing, or redistribution). See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for the complete verbatim license text.
- **Open-Source Dependencies & Fonts:** All npm and PyPI packages declared in [`frontend/package.json`](frontend/package.json) / [`frontend/package-lock.json`](frontend/package-lock.json) and [`backend/requirements.txt`](backend/requirements.txt), as well as Google Fonts (`Cormorant Garamond`, `Outfit`, `JetBrains Mono`) and built-in ReportLab Type1 fonts, remain governed by their respective licenses.
