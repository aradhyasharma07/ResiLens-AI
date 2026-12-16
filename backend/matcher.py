from __future__ import annotations

from datetime import datetime, timezone
import re
from typing import Any, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

HUMAN_REVIEW_DISCLAIMER = (
    "Automated screening metrics are heuristic decision-support indicators for human review, "
    "not an automated employment decision or a calibrated probability of hiring success."
)

TAXONOMY_LIMITATION_NOTE = (
    "Skill extraction relies on a curated technical taxonomy and regex matching; "
    "niche, domain-specific, or unconventionally abbreviated skills may not be detected."
)

# (canonical_name, regex_pattern, case_sensitive)
_RAW_SKILL_PATTERNS: list[tuple[str, str, bool]] = [
    # Programming Languages
    ("Python", r"(?<![A-Za-z0-9_])python(?![A-Za-z0-9_])", False),
    ("Java", r"(?<![A-Za-z0-9_])java(?![A-Za-z0-9_]|script)", False),
    ("JavaScript", r"(?<![A-Za-z0-9_])(?:javascript|js)(?![A-Za-z0-9_])", False),
    ("TypeScript", r"(?<![A-Za-z0-9_])(?:typescript|ts)(?![A-Za-z0-9_])", False),
    ("C++", r"(?<![A-Za-z0-9_+#])c\+\+(?![A-Za-z0-9_+#])", False),
    ("C#", r"(?<![A-Za-z0-9_+#])c#(?![A-Za-z0-9_+#])", False),
    ("C", r"(?<![A-Za-z0-9_+#.])c(?![A-Za-z0-9_+#.])", False),
    ("Go", r"(?<![A-Za-z0-9_])(?:Go|Golang|golang)(?![A-Za-z0-9_])", True),
    ("Rust", r"(?<![A-Za-z0-9_])rust(?![A-Za-z0-9_])", False),
    ("PHP", r"(?<![A-Za-z0-9_])php(?![A-Za-z0-9_])", False),
    ("Ruby", r"(?<![A-Za-z0-9_])ruby(?![A-Za-z0-9_])", False),
    ("Swift", r"(?<![A-Za-z0-9_])swift(?![A-Za-z0-9_])", False),
    ("Kotlin", r"(?<![A-Za-z0-9_])kotlin(?![A-Za-z0-9_])", False),
    ("SQL", r"(?<![A-Za-z0-9_])sql(?![A-Za-z0-9_])", False),
    ("HTML", r"(?<![A-Za-z0-9_])html5?(?![A-Za-z0-9_])", False),
    ("CSS", r"(?<![A-Za-z0-9_])css3?(?![A-Za-z0-9_])", False),
    ("Bash", r"(?<![A-Za-z0-9_])(?:bash|shell\s+scripting)(?![A-Za-z0-9_])", False),

    # Frontend & Mobile Frameworks
    ("React Native", r"(?<![A-Za-z0-9_])react\s+native(?![A-Za-z0-9_])", False),
    ("React", r"(?<![A-Za-z0-9_])react(?:\.?js)?(?![A-Za-z0-9_])(?!\s+native\b)", False),
    ("Next.js", r"(?<![A-Za-z0-9_])next(?:\.?js)(?![A-Za-z0-9_])", False),
    ("Angular", r"(?<![A-Za-z0-9_])angular(?:\.?js)?(?![A-Za-z0-9_])", False),
    ("Vue.js", r"(?<![A-Za-z0-9_])vue(?:\.?js)?(?![A-Za-z0-9_])", False),
    ("Tailwind CSS", r"(?<![A-Za-z0-9_])tailwind(?:\s*css)?(?![A-Za-z0-9_])", False),
    ("Flutter", r"(?<![A-Za-z0-9_])flutter(?![A-Za-z0-9_])", False),

    # Backend & APIs
    ("Node.js", r"(?<![A-Za-z0-9_])node(?:\.?js)(?![A-Za-z0-9_])", False),
    ("Express.js", r"(?<![A-Za-z0-9_])express(?:\.?js)?(?![A-Za-z0-9_])", False),
    ("FastAPI", r"(?<![A-Za-z0-9_])fastapi(?![A-Za-z0-9_])", False),
    ("Django", r"(?<![A-Za-z0-9_])django(?![A-Za-z0-9_])", False),
    ("Flask", r"(?<![A-Za-z0-9_])flask(?![A-Za-z0-9_])", False),
    ("Spring Boot", r"(?<![A-Za-z0-9_])spring\s+boot(?![A-Za-z0-9_])", False),
    ("ASP.NET", r"(?<![A-Za-z0-9_])(?:asp\.net|\.net\s+core|\.net)(?![A-Za-z0-9_])", False),
    ("REST API", r"(?<![A-Za-z0-9_])(?:rest\s*apis?|restful\s*apis?)(?![A-Za-z0-9_])", False),
    ("GraphQL", r"(?<![A-Za-z0-9_])graphql(?![A-Za-z0-9_])", False),
    ("Microservices", r"(?<![A-Za-z0-9_])microservices?(?![A-Za-z0-9_])", False),

    # Databases & Messaging
    ("PostgreSQL", r"(?<![A-Za-z0-9_])(?:postgres(?:ql)?)(?![A-Za-z0-9_])", False),
    ("MySQL", r"(?<![A-Za-z0-9_])mysql(?![A-Za-z0-9_])", False),
    ("MongoDB", r"(?<![A-Za-z0-9_])mongodb(?![A-Za-z0-9_])", False),
    ("Redis", r"(?<![A-Za-z0-9_])redis(?![A-Za-z0-9_])", False),
    ("SQLite", r"(?<![A-Za-z0-9_])sqlite(?![A-Za-z0-9_])", False),
    ("Elasticsearch", r"(?<![A-Za-z0-9_])elasticsearch(?![A-Za-z0-9_])", False),
    ("Kafka", r"(?<![A-Za-z0-9_])(?:apache\s+)?kafka(?![A-Za-z0-9_])", False),
    ("RabbitMQ", r"(?<![A-Za-z0-9_])rabbitmq(?![A-Za-z0-9_])", False),

    # Cloud & DevOps
    ("AWS", r"(?<![A-Za-z0-9_])(?:aws|amazon\s+web\s+services)(?![A-Za-z0-9_])", False),
    ("GCP", r"(?<![A-Za-z0-9_])(?:gcp|google\s+cloud(?:\s+platform)?)(?![A-Za-z0-9_])", False),
    ("Azure", r"(?<![A-Za-z0-9_])(?:microsoft\s+)?azure(?![A-Za-z0-9_])", False),
    ("Docker", r"(?<![A-Za-z0-9_])docker(?![A-Za-z0-9_])", False),
    ("Kubernetes", r"(?<![A-Za-z0-9_])(?:kubernetes|k8s)(?![A-Za-z0-9_])", False),
    ("Terraform", r"(?<![A-Za-z0-9_])terraform(?![A-Za-z0-9_])", False),
    ("CI/CD", r"(?<![A-Za-z0-9_])ci\s*/\s*cd(?![A-Za-z0-9_])", False),
    ("GitHub Actions", r"(?<![A-Za-z0-9_])github\s+actions(?![A-Za-z0-9_])", False),
    ("Jenkins", r"(?<![A-Za-z0-9_])jenkins(?![A-Za-z0-9_])", False),
    ("Linux", r"(?<![A-Za-z0-9_])linux(?![A-Za-z0-9_])", False),
    ("Nginx", r"(?<![A-Za-z0-9_])nginx(?![A-Za-z0-9_])", False),

    # ML, AI & Data Science
    ("Machine Learning", r"(?<![A-Za-z0-9_])machine\s+learning(?![A-Za-z0-9_])", False),
    ("Deep Learning", r"(?<![A-Za-z0-9_])deep\s+learning(?![A-Za-z0-9_])", False),
    ("NLP", r"(?<![A-Za-z0-9_])(?:nlp|natural\s+language\s+processing)(?![A-Za-z0-9_])", False),
    ("PyTorch", r"(?<![A-Za-z0-9_])pytorch(?![A-Za-z0-9_])", False),
    ("TensorFlow", r"(?<![A-Za-z0-9_])tensorflow(?![A-Za-z0-9_])", False),
    ("scikit-learn", r"(?<![A-Za-z0-9_])(?:scikit-learn|sklearn)(?![A-Za-z0-9_])", False),
    ("Pandas", r"(?<![A-Za-z0-9_])pandas(?![A-Za-z0-9_])", False),
    ("NumPy", r"(?<![A-Za-z0-9_])numpy(?![A-Za-z0-9_])", False),
    ("Apache Spark", r"(?<![A-Za-z0-9_])(?:apache\s+)?spark(?![A-Za-z0-9_])", False),
    ("Airflow", r"(?<![A-Za-z0-9_])(?:apache\s+)?airflow(?![A-Za-z0-9_])", False),
    ("LLM", r"(?<![A-Za-z0-9_])(?:llms?|large\s+language\s+models?)(?![A-Za-z0-9_])", False),
    ("LangChain", r"(?<![A-Za-z0-9_])langchain(?![A-Za-z0-9_])", False),
    ("Power BI", r"(?<![A-Za-z0-9_])power\s*bi(?![A-Za-z0-9_])", False),
    ("Tableau", r"(?<![A-Za-z0-9_])tableau(?![A-Za-z0-9_])", False),

    # Tools & Testing
    ("Git", r"(?<![A-Za-z0-9_])git(?![A-Za-z0-9_]|hub|lab)", False),
    ("GitHub", r"(?<![A-Za-z0-9_])github(?![A-Za-z0-9_])(?!\s+actions\b)", False),
    ("Pytest", r"(?<![A-Za-z0-9_])pytest(?![A-Za-z0-9_])", False),
    ("Jest", r"(?<![A-Za-z0-9_])jest(?![A-Za-z0-9_])", False),
    ("Figma", r"(?<![A-Za-z0-9_])figma(?![A-Za-z0-9_])", False),
    ("Jira", r"(?<![A-Za-z0-9_])jira(?![A-Za-z0-9_])", False),
]

COMPILED_SKILLS: list[tuple[str, re.Pattern[str]]] = [
    (name, re.compile(pattern, 0 if case_sensitive else re.IGNORECASE))
    for name, pattern, case_sensitive in _RAW_SKILL_PATTERNS
]

_PREFERRED_SECTION_RE = re.compile(
    r"\b(?:preferred|nice\s+to\s+have|bonus|optional|plus|good\s+to\s+have|desirable)\b",
    re.IGNORECASE,
)

_EXPERIENCE_YEARS_RE = re.compile(
    r"(?:at\s+least\s+|minimum\s+(?:of\s+)?|over\s+|around\s+)?"
    r"(\d{1,2}(?:\.\d+)?)\s*(?:\+|plus)?\s*(?:-\s*\d{1,2}(?:\.\d+)?)?\s*"
    r"(?:years?|yrs?)\b",
    re.IGNORECASE,
)

_DATE_RANGE_RE = re.compile(
    r"\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(20\d{2}|present|current|now)\b",
    re.IGNORECASE,
)


def extract_skills(text: str) -> list[str]:
    if not text or not text.strip():
        return []
    found: list[str] = []
    for name, regex in COMPILED_SKILLS:
        if regex.search(text):
            found.append(name)
    return found


def extract_jd_skills_by_priority(jd_text: str) -> tuple[list[str], list[str]]:
    """Separate JD skills into required vs preferred based on line/section cues."""
    if not jd_text or not jd_text.strip():
        return [], []

    required: list[str] = []
    preferred: list[str] = []
    in_preferred_section = False

    for raw_line in jd_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        is_pref_line = bool(_PREFERRED_SECTION_RE.search(line))
        if is_pref_line and line.endswith(":"):
            in_preferred_section = True
        elif re.match(r"^(?:required|requirements|must\s+have|qualifications)\b", line, re.IGNORECASE):
            in_preferred_section = False

        line_skills = extract_skills(line)
        target = preferred if (is_pref_line or in_preferred_section) else required
        for skill in line_skills:
            if skill not in target:
                target.append(skill)

    # If a skill is explicitly required, keep it out of preferred
    preferred = [s for s in preferred if s not in required]
    return required, preferred


def compute_textual_similarity(resume_text: str, jd_text: str) -> Optional[float]:
    if not resume_text or not jd_text:
        return None
    if len(resume_text.strip()) < 20 or len(jd_text.strip()) < 10:
        return None

    try:
        vec = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=3000,
        )
        matrix = vec.fit_transform([resume_text, jd_text])
        if matrix.shape[1] == 0:
            return None
        sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        sim = max(0.0, min(1.0, sim))
        return round(sim * 100, 1)
    except ValueError:
        return None


def _extract_max_years(text: str) -> Optional[float]:
    matches = [float(m.group(1)) for m in _EXPERIENCE_YEARS_RE.finditer(text)]
    valid = [y for y in matches if 0.0 < y <= 45.0]
    if valid:
        return max(valid)
    return None


def _extract_date_span_years(text: str) -> Optional[float]:
    current_year = datetime.now(timezone.utc).year
    spans: list[tuple[int, int]] = []
    for m in _DATE_RANGE_RE.finditer(text):
        start_y = int(m.group(1))
        end_raw = m.group(2).lower()
        end_y = current_year if end_raw in ("present", "current", "now") else int(end_raw)
        if 1970 <= start_y <= end_y <= current_year + 1 and (end_y - start_y) <= 45:
            spans.append((start_y, end_y))

    if not spans:
        return None

    # Merge overlapping intervals so concurrent roles are not double-counted
    spans.sort()
    merged: list[list[int]] = [[spans[0][0], spans[0][1]]]
    for start_y, end_y in spans[1:]:
        if start_y <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end_y)
        else:
            merged.append([start_y, end_y])

    total_years = sum(max(1, end_y - start_y) for start_y, end_y in merged)
    return float(min(total_years, 45))


def compute_experience_fit(resume_text: str, jd_text: str) -> tuple[Optional[float], str]:
    jd_years = _extract_max_years(jd_text or "")
    if jd_years is None:
        return (
            None,
            "Job description does not state a numeric years-of-experience requirement.",
        )

    explicit_resume_years = _extract_max_years(resume_text or "")
    span_resume_years = _extract_date_span_years(resume_text or "")

    if explicit_resume_years is not None and span_resume_years is not None:
        resume_years = max(explicit_resume_years, span_resume_years)
    elif explicit_resume_years is not None:
        resume_years = explicit_resume_years
    elif span_resume_years is not None:
        resume_years = span_resume_years
    else:
        return (
            None,
            f"Job description states {jd_years:g}+ years of experience, but no explicit "
            "experience duration was detected in the resume (human review recommended).",
        )

    fit_ratio = min(resume_years / jd_years, 1.0)
    score = round(fit_ratio * 100, 1)
    evidence = (
        f"Resume evidences ~{resume_years:g} year(s) of experience against "
        f"{jd_years:g}+ year(s) stated in the job description."
    )
    return score, evidence


def evaluate_resume_against_jd(resume_text: str, jd_text: str) -> dict[str, Any]:
    resume_skills = extract_skills(resume_text)
    resume_skill_set = set(resume_skills)

    required_jd, preferred_jd = extract_jd_skills_by_priority(jd_text)
    all_jd_skills = required_jd + [s for s in preferred_jd if s not in required_jd]

    matched_required = [s for s in required_jd if s in resume_skill_set]
    missing_required = [s for s in required_jd if s not in resume_skill_set]
    matched_preferred = [s for s in preferred_jd if s in resume_skill_set]
    missing_preferred = [s for s in preferred_jd if s not in resume_skill_set]

    matched_skills = matched_required + matched_preferred
    missing_skills = missing_required + missing_preferred

    skills_match: Optional[float] = None
    if all_jd_skills:
        if required_jd and preferred_jd:
            req_ratio = len(matched_required) / len(required_jd)
            pref_ratio = len(matched_preferred) / len(preferred_jd)
            skills_match = round((0.8 * req_ratio + 0.2 * pref_ratio) * 100, 1)
        else:
            skills_match = round((len(matched_skills) / len(all_jd_skills)) * 100, 1)

    textual_similarity = compute_textual_similarity(resume_text, jd_text)
    experience_fit, experience_evidence = compute_experience_fit(resume_text, jd_text)

    base_weights = {
        "skillsMatch": (0.50, skills_match),
        "textualSimilarity": (0.30, textual_similarity),
        "experienceFit": (0.20, experience_fit),
    }

    active_weight_sum = sum(w for w, val in base_weights.values() if val is not None)
    effective_weights: dict[str, float] = {}
    overall_score: Optional[float] = None

    if active_weight_sum > 0:
        weighted_total = 0.0
        for key, (base_w, val) in base_weights.items():
            if val is not None:
                norm_w = base_w / active_weight_sum
                effective_weights[key] = round(norm_w, 4)
                weighted_total += val * norm_w
            else:
                effective_weights[key] = 0.0
        overall_score = round(max(0.0, min(100.0, weighted_total)), 1)
    else:
        effective_weights = {k: 0.0 for k in base_weights}

    score_breakdown = {
        "formula": (
            "Weighted average of available components (base weights: "
            "50% skillsMatch, 30% textualSimilarity, 20% experienceFit; "
            "unavailable metrics excluded and weights redistributed proportionally)."
        ),
        "weights": effective_weights,
        "requiredSkillsTotal": len(required_jd),
        "requiredSkillsMatched": len(matched_required),
        "preferredSkillsTotal": len(preferred_jd),
        "preferredSkillsMatched": len(matched_preferred),
        "resumeSkillsDetected": resume_skills,
        "experienceEvidence": experience_evidence,
    }

    explanation_parts: list[str] = []
    if skills_match is not None:
        explanation_parts.append(
            f"Skills Match: {skills_match}% ({len(matched_skills)}/{len(all_jd_skills)} JD skills evidenced)."
        )
    else:
        explanation_parts.append("Skills Match: Unavailable (no recognizable taxonomy skills in JD).")

    if textual_similarity is not None:
        explanation_parts.append(
            f"Textual Similarity: {textual_similarity}% (TF-IDF lexical overlap, not deep semantic understanding)."
        )
    else:
        explanation_parts.append("Textual Similarity: Unavailable (insufficient vocabulary).")

    if experience_fit is not None:
        explanation_parts.append(f"Experience Fit: {experience_fit}%. {experience_evidence}")
    else:
        explanation_parts.append(f"Experience Fit: Unavailable. {experience_evidence}")

    explanation_parts.append(TAXONOMY_LIMITATION_NOTE)
    explanation_parts.append(HUMAN_REVIEW_DISCLAIMER)

    return {
        "overallScore": overall_score,
        "skillsMatch": skills_match,
        "textualSimilarity": textual_similarity,
        "experienceFit": experience_fit,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "scoreBreakdown": score_breakdown,
        "analysisExplanation": " ".join(explanation_parts),
    }


def redact_pii_for_ai(text: str) -> str:
    if not text:
        return ""
    redacted = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "[EMAIL]", text)
    redacted = re.sub(r"\b(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})\b", "[PHONE]", redacted)
    redacted = re.sub(r"https?://\S+", "[URL]", redacted)
    return redacted
