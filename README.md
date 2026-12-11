<div align="center">

# ResiLens AI

### Intelligent Resume Screening & Recruitment Assistance

A full-stack machine learning and NLP application that transforms resume documents into structured screening results and AI-assisted recruiter feedback.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-ResiLens%20AI-176B47?style=for-the-badge&logo=render&logoColor=white)](https://resilens-ai-frontend.onrender.com/)
[![API Documentation](https://img.shields.io/badge/API%20Docs-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://resilens-ai-backend.onrender.com/docs)

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Scikit--learn](https://img.shields.io/badge/Scikit--learn-ML-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)

[Overview](#overview) · [Features](#key-features) · [Architecture](#system-architecture) · [ML Pipeline](#machine-learning-pipeline) · [Setup](#getting-started) · [API](#api-reference)

</div>

---

## Overview

Manual resume screening can be repetitive and difficult to scale. ResiLens AI explores how machine learning, natural language processing and generative AI can assist recruiters in reviewing candidate profiles more efficiently.

The application accepts a resume and job description, extracts and validates document text, performs binary classification using a trained Logistic Regression model, and generates natural-language feedback through OpenRouter. Results are presented in a dedicated evaluation interface, with analysis records stored in MongoDB.

ResiLens AI is an academic recruitment decision-support prototype. Its predictions are intended to support human review, not replace hiring decisions.

## Live application

| Service | Link |
| :--- | :--- |
| Web application | [Launch ResiLens AI](https://resilens-ai-frontend.onrender.com/) |
| Backend API | [FastAPI interactive documentation](https://resilens-ai-backend.onrender.com/docs) |
| Source code | [GitHub repository](https://github.com/aradhyasharma07/ResiLens-AI) |

> Hosted services may take time to respond after a period of inactivity.

## Key features

| Feature | Description |
| :--- | :--- |
| **Resume ingestion** | Upload PDF, DOCX or TXT files and extract readable text using document parsing libraries. |
| **Document validation** | Identify empty, insufficient or potentially non-resume documents using text length and keyword-based checks. |
| **ML classification** | Classify resume text as Shortlisted or Rejected using TF-IDF features and Logistic Regression. |
| **Evaluation dashboard** | Display the predicted outcome, model-derived confidence, skills and experience indicators, resume text preview and job description. |
| **AI-generated feedback** | Generate recruiter-oriented commentary using the supplied job description, resume excerpt and ML outcome. |
| **Recruiter assistant** | Ask recruitment-related questions through an integrated AI chatbot with Markdown-rendered replies. |
| **Analysis history** | Retrieve recent analysis records from MongoDB and reopen saved evaluations and original documents. |
| **Account interface** | Email signup and login with hashed password storage, Google sign-in UI, profile information and logout. |

## Application workflow

1. Open the web application and sign in or create an account.
2. Navigate to the analysis dashboard and upload a supported resume.
3. Enter the job description for the target position.
4. Submit the document for text extraction, validation and ML inference.
5. Review the classification, score indicators, extracted text and AI-generated feedback.
6. Revisit previous analyses from History or use the Recruiter Assistant for additional guidance.

## System architecture

The project separates the presentation layer, REST API, machine learning inference, generative AI integration and data persistence.

```mermaid
flowchart TD
    U["Recruiter / Reviewer"] --> F["Next.js + React frontend"]
    F <-->|REST / JSON and multipart| B["FastAPI backend"]

    B --> P["PDF / DOCX / TXT text extraction"]
    P --> V{"Resume validation"}
    V -->|Invalid| R["Rejected document response"]
    V -->|Valid| T["TF-IDF vectorizer"]
    T --> M["Logistic Regression"]
    M --> A["Classification + score indicators"]
    A --> G["OpenRouter AI feedback"]
    B <-->|Recruiter chat| G
    A --> D["MongoDB analysis records"]
    G --> D
    B --> S["Local resume file storage"]
    B <--> C["MongoDB user records"]
    D --> B
    R --> B
    B --> F
```

### Technology stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | Next.js 15.3.3, React 19, TypeScript, Tailwind CSS 4 |
| UI and rendering | React Icons, Lucide React, React Markdown |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Machine learning | Scikit-learn, NumPy, SciPy |
| Natural language processing | TF-IDF vectorization, English stop-word filtering, keyword-based validation |
| Document processing | PyMuPDF, python-docx |
| Generative AI | OpenAI Python SDK through OpenRouter (`openrouter/auto`) |
| Database | MongoDB, PyMongo |
| Account handling | Werkzeug password hashing, Google OAuth frontend integration |
| Deployment | Render static frontend and backend web service |

## Machine learning pipeline

The screening engine uses supervised binary text classification, independent of the generative AI feedback layer.

### Training configuration

| Parameter | Configuration |
| :--- | :--- |
| Dataset | 60 bundled labeled text documents (30 shortlisted, 30 rejected) |
| Training labels | `1 = Shortlisted`, `0 = Rejected` |
| Train/test split | 80% / 20% |
| Random state | 42 |
| Feature extraction | TF-IDF with English stop-word removal |
| Maximum vocabulary | 5,000 features |
| Classifier | Logistic Regression |
| Maximum iterations | 1,000 |
| Evaluation metric | Holdout accuracy, printed by the training script |
| Saved artifacts | `model.pkl` and `vectorizer.pkl` |

### Inference process

```mermaid
flowchart LR
    A["Resume text"] --> B["TF-IDF transform"]
    B --> C["Logistic Regression"]
    C --> D["Class probabilities"]
    D --> E{"Shortlist probability >= 0.50?"}
    E -->|Yes| F["Shortlisted"]
    E -->|No| G["Rejected"]
```

The fitted vectorizer converts incoming text into the same feature space used during training. Logistic Regression produces class probabilities, and the backend applies a 0.50 shortlist threshold.

The displayed confidence is a transformed model score, not a calibrated probability of hiring success. Skills match and experience fit are heuristic indicators derived from that score. The job description is included in the AI feedback prompt, but is not an input to the current classifier. Exact skill extraction and genuine job-specific similarity scoring remain potential improvements.

## Project structure

```text
ResiLens-AI/
|-- backend/
|   |-- data/
|   |   |-- shortlisted/          # Positive training examples
|   |   `-- rejected/             # Negative training examples
|   |-- uploaded_resumes/         # Locally stored uploaded documents
|   |-- main.py                   # FastAPI routes and inference pipeline
|   |-- models.py                 # Pydantic model definitions
|   |-- train_model.py            # Model training and evaluation
|   |-- model.pkl                 # Trained Logistic Regression model
|   |-- vectorizer.pkl            # Fitted TF-IDF vectorizer
|   `-- requirements.txt          # Python dependencies
|-- frontend/
|   |-- app/
|   |   |-- components/           # Navigation and recruiter assistant
|   |   |-- dashboard/            # Resume upload and analysis
|   |   |-- history/              # Previous evaluations
|   |   |-- login/                # Account interface
|   |   |-- profile/              # Profile and logout
|   |   |-- results/              # Candidate evaluation
|   |   |-- page.tsx              # Landing page
|   |   `-- layout.tsx            # Shared layout and providers
|   |-- public/
|   |-- next.config.ts            # Static export configuration
|   `-- package.json
|-- .gitignore
`-- README.md
```

## Getting started

### Prerequisites

- Python 3.10 or newer
- Node.js 20+ and npm
- A MongoDB connection URI
- An OpenRouter API key
- Git

### 1. Clone the repository

```bash
git clone https://github.com/aradhyasharma07/ResiLens-AI.git
cd ResiLens-AI
```

### 2. Configure the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows (PowerShell)**

```powershell
.\venv\Scripts\Activate.ps1
```

**macOS / Linux**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Create a `backend/.env` file:

```dotenv
MONGO_URI=your_mongodb_connection_uri
OPENROUTER_API_KEY=your_openrouter_api_key
```

Keep credentials private; never commit the `.env` file.

Start the API from the `backend/` directory so the relative model and vectorizer paths resolve correctly:

```bash
python -m uvicorn main:app --reload --port 8000
```

Interactive API documentation: [http://localhost:8000/docs](http://localhost:8000/docs)

### 3. Configure the frontend

Open another terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Local backend integration:** The current frontend uses the deployed backend URL directly in its API calls. To test against your local FastAPI instance, replace `https://resilens-ai-backend.onrender.com` with `http://localhost:8000` in the affected frontend API calls. The backend already permits the local frontend origin.

If configuring Google sign-in for a different environment, use your own Google OAuth client ID in `frontend/app/layout.tsx` and configure the permitted origins. Full server-side Google authentication is not yet implemented in the current backend.

### 4. Retrain the model (optional)

The repository includes pre-trained artifacts, so retraining is not required to start the API. To regenerate the model using the bundled training dataset, run the following from the activated backend environment:

```bash
python train_model.py
```

This prints the holdout accuracy and rewrites `model.pkl` and `vectorizer.pkl`. Keep both artifacts together and use compatible Scikit-learn versions. Only load trusted pickle files.

## API reference

Base URL: `https://resilens-ai-backend.onrender.com`

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| POST | `/signup` | Create an email/password account. |
| POST | `/login` | Verify email/password credentials. |
| POST | `/analyze` | Accept a resume file and job description; return a screening result. |
| GET | `/history` | Retrieve up to 100 recent analysis records. |
| GET | `/open-resume` | Open a stored resume document. |
| POST | `/chat` | Generate a recruiter-assistant reply. |
| GET | `/docs` | Browse and test the OpenAPI endpoints. |

### Analyze a resume

Send a multipart form with the fields `file` and `job_description`. For example, using a synthetic or anonymized sample document against a local backend:

```bash
curl -X POST "http://localhost:8000/analyze" \
  -F "file=@sample-resume.pdf" \
  -F "job_description=Python developer with REST API and SQL experience"
```

A typical response contains the following fields:

| Field | Meaning |
| :--- | :--- |
| `fileName` | Original document name |
| `result` | Shortlisted or Rejected |
| `confidence` | Model-derived score |
| `skillsMatch`, `experienceFit` | Heuristic evaluation indicators |
| `feedback` | AI-generated feedback or validation message |
| `matchedSkills` | Reserved field; currently an empty list |
| `preview` | Extracted resume text excerpt |
| `jobDescription` | Submitted job description |
| `time` | Analysis timestamp |
| `resumePath` | Stored document path |
| `_id` | MongoDB record ID for persisted analyses |

### Database design

The backend uses the `resilens_ai` MongoDB database.

| Collection | Responsibility |
| :--- | :--- |
| `users` | Stores account names, emails and hashed passwords. |
| `resume_analysis` | Stores valid-resume analysis outcomes, scores, feedback, previews, job descriptions and document references. |

Original uploaded files are saved to the backend's `uploaded_resumes/` directory. Invalid documents can return a rejection response without creating a MongoDB analysis record.

## Deployment

The project is structured for separate frontend and backend deployment on Render.

| Setting | Frontend | Backend |
| :--- | :--- | :--- |
| Service type | Static Site | Web Service |
| Root directory | `frontend` | `backend` |
| Build command | `npm ci && npm run build` | `pip install -r requirements.txt` |
| Publish directory | `out` | Not applicable |
| Start command | Not applicable | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Environment variables | None required by the current frontend | `MONGO_URI`, `OPENROUTER_API_KEY` |

These settings describe the repository's deployment configuration requirements. The frontend's `next.config.ts` enables static export. For durable file access, configure persistent storage or migrate uploaded documents to an object-storage service; the default local filesystem may be ephemeral.

## Current scope & future improvements

ResiLens AI is a functional academic prototype, with the following opportunities for further development:

- [ ] Job-description-aware semantic matching and explicit skill extraction.
- [ ] Larger, more representative labeled dataset and evaluation with precision, recall, F1-score and fairness assessments.
- [ ] Server-side authentication, verified Google login, authorization and user-isolated history.
- [ ] Hardened file handling, upload limits, controlled downloads and retention policies.
- [ ] Persistent document storage and automated integration tests.
- [ ] Configurable frontend API base URL and reproducible dependency versions.

**Responsible use:** Use synthetic or anonymized resumes for demonstrations. Resume excerpts and job descriptions are sent to an external AI provider for feedback. Obtain appropriate consent before processing real candidate information. The current application has not been validated for production hiring, and its output should not be used as the sole basis for employment decisions.

## Author

**Aradhya Sharma**

[GitHub Profile](https://github.com/aradhyasharma07) · [ResiLens AI Repository](https://github.com/aradhyasharma07/ResiLens-AI)

---

<div align="center">

**ResiLens AI** — Machine learning for recruitment decision support.

If you find this project useful, consider starring the repository.

</div>
