"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { apiFetch, ApiError } from "../lib/api";
import { AuthUser, getStoredUser, isAuthenticated } from "../lib/auth";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTS = [".pdf", ".docx", ".txt"];

type StatsData = {
  totalAnalyses: number;
  shortlistedCount: number;
  rejectedCount: number;
  shortlistRate: number;
  averageCompatibility: number | null;
  averageConfidence: number;
  recentAnalyses: Array<{
    _id: string;
    fileName: string;
    overallScore?: number | null;
    modelProbability?: number | null;
    confidence?: number | null;
    isLegacyRecord?: boolean;
    time?: string;
    result?: string;
  }>;
};

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLDivElement | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [stats, setStats] = useState<StatsData | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [selectedMode, setSelectedMode] = useState<"standard" | "deep">("standard");
  const [jobDescription, setJobDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setUser(getStoredUser());
    setAuthReady(true);
    void loadStats();

    const handleFocus = () => {
      if (isAuthenticated()) {
        void loadStats();
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [router]);

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const data = await apiFetch<StatsData>("/stats");
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 90 ? prev : prev + 10));
    }, 350);
    return () => clearInterval(interval);
  }, [loading]);

  const validateAndSetFile = (candidate: File | null) => {
    setErrorMsg("");
    if (!candidate) {
      setFile(null);
      return;
    }

    const lower = candidate.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setErrorMsg("Unsupported file format. Please upload a PDF, DOCX, or TXT file.");
      return;
    }

    if (candidate.size === 0) {
      setErrorMsg("The selected file is empty.");
      return;
    }

    if (candidate.size > MAX_FILE_BYTES) {
      setErrorMsg("File exceeds the 10 MB upload limit.");
      return;
    }

    setFile(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    validateAndSetFile(dropped);
  };

  const handleAnalyze = async () => {
    if (loading) return;
    setErrorMsg("");

    if (!file) {
      setErrorMsg("Please upload a resume file (PDF, DOCX, or TXT) first.");
      return;
    }

    if (!jobDescription.trim()) {
      setErrorMsg("Please paste a job description to compare against.");
      return;
    }

    setLoading(true);
    setProgress(15);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_description", jobDescription.trim());
    formData.append("analysis_mode", selectedMode);

    try {
      const data = await apiFetch<Record<string, unknown>>("/analyze", {
        method: "POST",
        body: formData,
      });

      setProgress(100);
      localStorage.setItem("latestResult", JSON.stringify(data));
      setTimeout(() => {
        router.push("/results");
      }, 300);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Unable to complete analysis. Please verify backend connection."
      );
      setLoading(false);
      setProgress(0);
    }
  };

  const handleResetForm = () => {
    setFile(null);
    setJobDescription("");
    setErrorMsg("");
    setSelectedMode("standard");
    uploadSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const openRecentResult = (item: StatsData["recentAnalyses"][number]) => {
    localStorage.setItem("latestResult", JSON.stringify(item));
    router.push("/results");
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-contrast)]" />
      </div>
    );
  }

  const step1Done = Boolean(file);
  const step2Done = jobDescription.trim().length > 0;
  const activeStep = loading ? 3 : step1Done && step2Done ? 3 : step1Done ? 2 : 1;

  return (
    <AppShell
      title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
      subtitle="Upload a candidate resume and match it against your role requirements"
      actions={
        <button
          type="button"
          onClick={handleResetForm}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
          <span>Reset Form</span>
        </button>
      }
    >
      {/* KPI Overview */}
      <section aria-label="Workspace statistics" className="grid gap-4 sm:grid-cols-3 mb-7">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Total Resumes Screened
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 hero-title text-4xl font-normal text-[var(--text-primary)]">
            {statsLoading ? (
              <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
            ) : (
              stats?.totalAnalyses ?? 0
            )}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Saved in your private MongoDB workspace
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Average JD Compatibility
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
              <BarChart3 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 hero-title text-4xl font-normal text-[var(--text-primary)]">
            {statsLoading ? (
              <span className="inline-block h-9 w-24 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
            ) : stats?.averageCompatibility != null ? (
              `${stats.averageCompatibility}%`
            ) : (
              "Unavailable"
            )}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Across JD-matched evaluations
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Recent Analyses
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          {statsLoading ? (
            <div className="mt-2 space-y-2">
              <div className="h-5 w-full animate-pulse rounded-md bg-[var(--bg-subtle)]" />
              <div className="h-5 w-4/5 animate-pulse rounded-md bg-[var(--bg-subtle)]" />
            </div>
          ) : stats && stats.recentAnalyses.length > 0 ? (
            <div className="space-y-1.5">
              {stats.recentAnalyses.slice(0, 3).map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => openRecentResult(item)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <span className="truncate font-medium text-[var(--text-primary)] max-w-[165px]">
                    {item.fileName}
                  </span>
                  <span className="mono-font text-[11px] font-medium text-[var(--brand-contrast)] shrink-0">
                    {typeof item.overallScore === "number"
                      ? `${item.overallScore}%`
                      : item.isLegacyRecord
                      ? "Legacy"
                      : "N/A"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No analyses yet. Submit your first resume below.
            </p>
          )}
        </div>
      </section>

      {/* Screening Studio */}
      <div
        ref={uploadSectionRef}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
      >
        {/* Dynamic Stepper */}
        <div className="mb-7 flex flex-wrap items-center gap-3 sm:gap-5 border-b border-[var(--border-subtle)] pb-5">
          {[
            { num: 1, label: "Upload Resume", done: step1Done },
            { num: 2, label: "Job Description", done: step2Done },
            { num: 3, label: "Run Analysis", done: loading },
          ].map((step, idx) => {
            const isCurrent = activeStep === step.num;
            return (
              <div key={step.num} className="flex items-center gap-2.5">
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    step.done
                      ? "bg-[#1C6B4A] text-white"
                      : isCurrent
                      ? "bg-[#1C6B4A]/15 text-[var(--brand-contrast)] border border-[var(--brand-border)]"
                      : "border border-[var(--border-strong)] text-[var(--text-muted)]"
                  }`}
                >
                  {step.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.num}
                </div>
                <span
                  className={`text-xs font-medium ${
                    step.done || isCurrent
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {step.label}
                </span>
                {idx < 2 && (
                  <div className="hidden sm:block h-px w-8 bg-[var(--border-subtle)]" />
                )}
              </div>
            );
          })}
        </div>

        <div className="grid gap-7 lg:grid-cols-12">
          {/* Left 8 Columns: Upload + JD */}
          <div className="space-y-6 lg:col-span-8">
            {/* Dropzone */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-[var(--text-primary)]">
                  Candidate Resume
                </label>
                <span className="text-xs text-[var(--text-muted)]">
                  PDF, DOCX, or TXT · Max 10 MB
                </span>
              </div>

              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-6 sm:p-7 text-center transition-colors ${
                  isDragging
                    ? "border-[#1C6B4A] bg-[var(--brand-soft)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-app)] hover:border-[#1C6B4A]/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0] || null)}
                />

                {!file ? (
                  <div className="flex flex-col items-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Drag and drop a resume here, or{" "}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[var(--brand-contrast)] underline underline-offset-2 hover:opacity-80"
                      >
                        browse files
                      </button>
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Stored privately in MongoDB GridFS for your account
                    </p>
                  </div>
                ) : (
                  <div className="mx-auto flex max-w-lg items-center justify-between gap-4 rounded-xl border border-[var(--brand-border)] bg-[var(--bg-surface)] px-4 py-3 text-left">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                        <FileUp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {file.name}
                        </p>
                        <p className="mono-font text-xs text-[var(--text-muted)]">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => validateAndSetFile(null)}
                        aria-label="Remove selected file"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Job Description */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="jobDescription"
                  className="text-sm font-medium text-[var(--text-primary)]"
                >
                  Target Job Description
                </label>
                <span className="mono-font text-xs text-[var(--text-muted)]">
                  {jobDescription.length} chars
                </span>
              </div>
              <textarea
                id="jobDescription"
                rows={7}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description — include required skills, preferred technologies, and years of experience..."
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1C6B4A] focus:outline-none focus:ring-2 focus:ring-[#1C6B4A]/20"
              />
            </div>
          </div>

          {/* Right 4 Columns: Analysis Depth & Run */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--brand-contrast)]" />
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Analysis Depth
                </span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    id: "standard" as const,
                    title: "Standard",
                    desc: "Skill gap extraction, TF-IDF similarity, experience evidence, and concise AI summary.",
                  },
                  {
                    id: "deep" as const,
                    title: "Deep Analysis",
                    desc: "All Standard metrics plus detailed strengths, gap risks, and technical interview focus.",
                  },
                ].map((mode) => {
                  const selected = selectedMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSelectedMode(mode.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        selected
                          ? "border-[#1C6B4A] bg-[var(--brand-soft)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {mode.title}
                        </span>
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#1C6B4A] bg-[#1C6B4A] text-white"
                              : "border-[var(--border-strong)]"
                          }`}
                        >
                          {selected && <CheckCircle2 className="h-3 w-3" />}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {mode.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Resume uploaded</span>
                  <span
                    className={
                      step1Done
                        ? "font-medium text-[var(--brand-contrast)]"
                        : "text-[var(--text-muted)]"
                    }
                  >
                    {step1Done ? "Ready" : "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Job description</span>
                  <span
                    className={
                      step2Done
                        ? "font-medium text-[var(--brand-contrast)]"
                        : "text-[var(--text-muted)]"
                    }
                  >
                    {step2Done ? "Ready" : "Pending"}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-5 py-3 text-sm font-medium text-white shadow-sm hover:from-[#14563A] hover:to-[#1C6B4A] disabled:cursor-not-allowed disabled:opacity-60 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing ({progress}%)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Run Analysis</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {loading && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[#1C6B4A] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Outputs support human review and do not automatically determine
                hiring decisions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
