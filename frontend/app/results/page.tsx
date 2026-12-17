"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  FileDown,
  FileText,
  History,
  Info,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import AppShell from "../components/AppShell";
import MarkdownContent from "../components/MarkdownContent";
import { ApiError, downloadProtectedPdf } from "../lib/api";
import { isAuthenticated } from "../lib/auth";

function formatWeightPct(weight: unknown): string {
  if (typeof weight !== "number") return "0%";
  const pct = Math.round(weight * 1000) / 10;
  return `${pct}%`;
}

type ScoreBreakdown = {
  weights?: {
    skillsMatch?: number;
    textualSimilarity?: number;
    experienceFit?: number;
  };
  experienceEvidence?: string;
};

type AnalysisResultRecord = {
  _id?: string;
  fileName?: string;
  result?: string;
  confidence?: number | null;
  overallScore?: number | null;
  skillsMatch?: number | null;
  textualSimilarity?: number | null;
  experienceFit?: number | null;
  matchedSkills?: string[];
  missingSkills?: string[];
  scoreBreakdown?: ScoreBreakdown | null;
  analysisExplanation?: string;
  modelPrediction?: string;
  modelProbability?: number | null;
  disclaimer?: string;
  isLegacyRecord?: boolean;
  feedback?: string;
  feedbackSource?: string;
  feedbackModel?: string | null;
  preview?: string;
  jobDescription?: string;
  time?: string;
  analysisMode?: string;
};

export default function ResultsPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<AnalysisResultRecord | null>(null);
  const [activeDocTab, setActiveDocTab] = useState<"resume" | "jd">("resume");
  const [ringAnimated, setRingAnimated] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setAuthReady(true);
    const saved = localStorage.getItem("latestResult");
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch {
        setData(null);
      }
    }
    const timer = requestAnimationFrame(() => setRingAnimated(true));
    return () => cancelAnimationFrame(timer);
  }, [router]);

  const formatMetric = (val: unknown): string =>
    typeof val === "number" ? `${val}%` : "Unavailable";

  const handleDownloadPdf = async () => {
    if (!data?._id || downloadingPdf) return;
    setDownloadingPdf(true);
    setDownloadError("");
    try {
      const safeStem = String(data.fileName || "Resume")
        .replace(/\.[^.]+$/, "")
        .replace(/[^A-Za-z0-9._-]+/g, "_");
      await downloadProtectedPdf(
        `/analyses/${data._id}/report`,
        `ResiLens_Analysis_${safeStem || "Resume"}.pdf`
      );
    } catch (err) {
      setDownloadError(
        err instanceof ApiError
          ? err.message
          : "Unable to download PDF report right now."
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-contrast)]" />
      </div>
    );
  }

  if (!data) {
    return (
      <AppShell
        title="Analysis Results"
        subtitle="Select an evaluation from History or run a new analysis"
      >
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <h2 className="hero-title mt-4 text-3xl font-normal">
            No analysis result selected
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Upload a resume on the Dashboard or open a saved record from History.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 rounded-full bg-[#1C6B4A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#14563A]"
            >
              <Plus className="h-4 w-4" />
              New Analysis
            </button>
            <button
              type="button"
              onClick={() => router.push("/history")}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
            >
              <History className="h-4 w-4" />
              View History
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const matchedSkills: string[] = Array.isArray(data.matchedSkills)
    ? data.matchedSkills
    : [];
  const missingSkills: string[] = Array.isArray(data.missingSkills)
    ? data.missingSkills
    : [];
  const breakdown = data.scoreBreakdown || null;

  const overallNumeric =
    data.isLegacyRecord
      ? typeof (data.modelProbability ?? data.confidence) === "number"
        ? Number(data.modelProbability ?? data.confidence)
        : null
      : typeof data.overallScore === "number"
      ? Number(data.overallScore)
      : null;

  const circumference = 2 * Math.PI * 52;
  const clampedScore =
    overallNumeric !== null ? Math.min(100, Math.max(0, overallNumeric)) : 0;
  const strokeDashoffset = ringAnimated
    ? circumference - (clampedScore / 100) * circumference
    : circumference;

  return (
    <AppShell
      title="Candidate Evaluation"
      subtitle={data.fileName || "Resume Analysis"}
      actions={
        <div className="flex items-center gap-2">
          {data._id && (
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--brand-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 transition-opacity"
            >
              {downloadingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileDown className="h-3.5 w-3.5" />
              )}
              <span>{downloadingPdf ? "Generating..." : "Download PDF Report"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push("/history")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">History</span>
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C6B4A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#14563A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Analyze Another</span>
          </button>
        </div>
      }
    >
      <div className="mb-4">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>
      </div>

      {/* Human Review Disclaimer */}
      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-soft)] px-4 py-3 text-xs text-[var(--text-primary)]">
        <Info className="h-4 w-4 shrink-0 text-[var(--brand-contrast)] mt-0.5" />
        <span>
          {data.disclaimer ||
            "Automated screening metrics are heuristic decision-support indicators for human review, not an automated employment decision or a calibrated probability of hiring success."}
        </span>
      </div>

      {downloadError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{downloadError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Columns */}
        <div className="space-y-6 lg:col-span-8">
          {/* Showcase Overview Card */}
          <section className="rounded-3xl bg-gradient-to-br from-[#0D241B] via-[#123125] to-[#0C1D17] p-6 sm:p-8 text-[#F4F7F5] shadow-lg border border-[#1E4736]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6EE7B7]">
                {data.isLegacyRecord
                  ? "Legacy Evaluation Record"
                  : "Resume–JD Compatibility"}
              </span>

              {data.isLegacyRecord ? (
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
                  Legacy Record (Pre-Phase 3)
                </span>
              ) : (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#C7D0CA]">
                  Mode: {data.analysisMode === "deep" ? "Deep Analysis" : "Standard"}
                </span>
              )}
            </div>

            <div className="grid items-center gap-8 sm:grid-cols-12">
              {/* Circular Gauge */}
              <div className="sm:col-span-4 flex flex-col items-center justify-center">
                <div className="relative h-36 w-36">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="9"
                    />
                    {overallNumeric !== null && (
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="#50E3A4"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-[stroke-dashoffset] duration-700 ease-out"
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="mono-font text-2xl font-semibold text-white">
                      {overallNumeric !== null ? `${overallNumeric}%` : "N/A"}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#9FB0A6]">
                      {data.isLegacyRecord ? "Legacy" : "JD Match"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Explanation & Submetrics */}
              <div className="sm:col-span-8 space-y-5">
                <p className="text-sm leading-relaxed text-[#D0D8D3]">
                  {data.isLegacyRecord
                    ? "Legacy analysis record created before Phase 3 JD-matching upgrade."
                    : matchedSkills.length + missingSkills.length > 0
                    ? `Matched ${matchedSkills.length} of ${
                        matchedSkills.length + missingSkills.length
                      } detected JD taxonomy skills${
                        typeof data.skillsMatch === "number"
                          ? ` (${data.skillsMatch}% weighted skills match)`
                          : ""
                      }.`
                    : "No recognizable JD taxonomy skills detected; compatibility reflects available textual and experience evidence."}
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      label: "Weighted Skills Match",
                      val: data.skillsMatch,
                      note: breakdown
                        ? `${matchedSkills.length}/${matchedSkills.length + missingSkills.length} raw JD skills`
                        : "Taxonomy",
                    },
                    {
                      label: "Textual Similarity",
                      val: data.textualSimilarity,
                      note: "TF-IDF cosine",
                    },
                    {
                      label: "Experience Fit",
                      val: data.experienceFit,
                      note: "Explicit years",
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                    >
                      <p className="text-[11px] text-[#9FB0A6]">{m.label}</p>
                      <p
                        className={
                          typeof m.val === "number"
                            ? "mt-1 mono-font text-lg font-semibold text-white"
                            : "mt-1.5 text-sm font-semibold text-[#C8D4CD]"
                        }
                      >
                        {formatMetric(m.val)}
                      </p>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#50E3A4] transition-all duration-700"
                          style={{
                            width:
                              typeof m.val === "number" && ringAnimated
                                ? `${Math.min(100, Math.max(0, m.val))}%`
                                : "0%",
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[10px] text-[#7F9187]">
                        {m.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Matched & Missing Skills */}
          <section className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="hero-title text-2xl font-medium">
                  Matched Skills
                </h2>
                <span className="mono-font rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--brand-contrast)]">
                  {matchedSkills.length}
                </span>
              </div>
              {matchedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {matchedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-medium text-[var(--brand-contrast)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No matched JD taxonomy skills detected.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="hero-title text-2xl font-medium">
                  Missing JD Skills
                </h2>
                <span className="mono-font rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {missingSkills.length}
                </span>
              </div>
              {missingSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No missing JD taxonomy skills detected.
                </p>
              )}
            </div>
          </section>

          {/* AI Recruiter Feedback */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--brand-contrast)]" />
                <h2 className="hero-title text-2xl font-medium">
                  AI Recruiter Feedback
                </h2>
              </div>
              {data.feedbackSource === "fallback" ? (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Deterministic Fallback (AI Unavailable)
                </span>
              ) : data.feedbackSource === "ai" ? (
                <span className="rounded-full border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand-contrast)]">
                  AI-Generated
                </span>
              ) : null}
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5">
              {data.feedback && data.feedback.trim() ? (
                <MarkdownContent content={data.feedback} variant="report" />
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  AI recruiter feedback unavailable.
                </p>
              )}
            </div>
          </section>

          {/* Detailed Methodology & Limitations */}
          {data.analysisExplanation && (
            <details className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-[var(--text-primary)]">
                <span>Methodology, Scoring Formula &amp; Limitations</span>
                <ChevronDown className="h-4 w-4 text-[var(--text-muted)] transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {data.analysisExplanation}
              </p>
            </details>
          )}

          {/* Document Inspection */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="hero-title text-2xl font-medium">
                Document Inspection
              </h2>
              <div className="flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveDocTab("resume")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                    activeDocTab === "resume"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Resume Preview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocTab("jd")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                    activeDocTab === "jd"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Job Description
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto whitespace-pre-wrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-xs leading-relaxed text-[var(--text-secondary)] mono-font">
              {activeDocTab === "resume"
                ? data.preview?.trim() || "Resume preview unavailable."
                : data.jobDescription?.trim() || "Job description unavailable."}
            </div>
          </section>
        </div>

        {/* Right 4 Columns */}
        <div className="space-y-6 lg:col-span-4">
          {breakdown && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h3 className="hero-title text-2xl font-medium mb-3">
                Score Breakdown
              </h3>
              <div className="space-y-3 text-xs">
                {[
                  {
                    label: "Skills Weight",
                    weight: breakdown.weights?.skillsMatch ?? 0,
                  },
                  {
                    label: "Similarity Weight",
                    weight: breakdown.weights?.textualSimilarity ?? 0,
                  },
                  {
                    label: "Experience Weight",
                    weight: breakdown.weights?.experienceFit ?? 0,
                  },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-secondary)]">{row.label}</span>
                      <span className="mono-font font-medium text-[var(--text-primary)]">
                        {formatWeightPct(row.weight)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-[#1C6B4A] dark:bg-[#2D9E6E]"
                        style={{
                          width: `${Math.min(100, Math.max(0, Number(row.weight || 0) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}

                {breakdown.experienceEvidence && (
                  <div className="pt-3 border-t border-[var(--border-subtle)]">
                    <p className="font-medium text-[var(--text-primary)] mb-1">
                      Experience Evidence
                    </p>
                    <p className="text-[var(--text-muted)] leading-relaxed">
                      {breakdown.experienceEvidence}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Legacy Classifier (Separated) */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              <h3 className="hero-title text-xl font-medium">
                Legacy ML Classifier — Experimental Baseline
              </h3>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Model-predicted class</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  {data.modelPrediction || data.result || "Unavailable"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Raw model probability</dt>
                <dd className="mono-font font-medium text-[var(--text-primary)]">
                  {typeof (data.modelProbability ?? data.confidence) === "number"
                    ? `${data.modelProbability ?? data.confidence}%`
                    : "Unavailable"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Historical training label</dt>
                <dd className="text-[var(--text-secondary)]">Shortlisted / Rejected</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              Trained on a small dataset of 60 sample resumes; its output is
              uncalibrated and kept strictly separate from JD compatibility. It
              does not represent a hiring decision.
            </p>
          </section>

          {/* Metadata */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h3 className="hero-title text-xl font-medium mb-3">
              Record Details
            </h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">File</dt>
                <dd className="truncate font-medium text-[var(--text-primary)] max-w-[180px]">
                  {data.fileName || "Unknown"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Analyzed</dt>
                <dd className="text-[var(--text-primary)]">{data.time || "N/A"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Mode</dt>
                <dd className="capitalize text-[var(--text-primary)]">
                  {data.analysisMode || "standard"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
