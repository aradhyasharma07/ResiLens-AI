"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { apiFetch, ApiError, downloadProtectedPdf, fetchProtectedBlob } from "../lib/api";
import { isAuthenticated } from "../lib/auth";

type HistoryItem = {
  _id: string;
  fileName: string;
  result?: string;
  overallScore?: number | null;
  skillsMatch?: number | null;
  experienceFit?: number | null;
  modelProbability?: number | null;
  confidence?: number | null;
  matchedSkills?: string[];
  missingSkills?: string[];
  isLegacyRecord?: boolean;
  time?: string;
  analysisMode?: string;
  hasResumeFile?: boolean;
};

export default function HistoryPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<
    "all" | "jd" | "legacy" | "standard" | "deep"
  >("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "score">("newest");

  const [pendingDelete, setPendingDelete] = useState<HistoryItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setAuthReady(true);
    void fetchHistory();
  }, [router]);

  const fetchHistory = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await apiFetch<HistoryItem[]>("/history");
      setHistory(Array.isArray(data) ? data : []);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setErrorMsg(
          error instanceof ApiError
            ? error.message
            : "Failed to fetch analysis history."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = history.filter((item) => {
      if (q && !(item.fileName || "").toLowerCase().includes(q)) return false;
      if (filterType === "jd" && item.isLegacyRecord) return false;
      if (filterType === "legacy" && !item.isLegacyRecord) return false;
      if (filterType === "standard" && item.analysisMode !== "standard")
        return false;
      if (filterType === "deep" && item.analysisMode !== "deep") return false;
      return true;
    });

    if (sortBy === "oldest") {
      return [...list].reverse();
    }
    if (sortBy === "score") {
      return [...list].sort((a, b) => {
        const sa = typeof a.overallScore === "number" ? a.overallScore : -1;
        const sb = typeof b.overallScore === "number" ? b.overallScore : -1;
        return sb - sa;
      });
    }
    return list;
  }, [history, searchQuery, filterType, sortBy]);

  const handleOpenResult = (item: HistoryItem) => {
    localStorage.setItem("latestResult", JSON.stringify(item));
    router.push("/results");
  };

  const handleOpenResume = async (analysisId: string) => {
    setErrorMsg("");
    try {
      const blob = await fetchProtectedBlob(`/analyses/${analysisId}/resume`);
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Original resume file is unavailable."
      );
    }
  };

  const handleDownloadReport = async (item: HistoryItem) => {
    if (!item._id || downloadingId === item._id) return;
    setDownloadingId(item._id);
    setErrorMsg("");
    try {
      const safeStem = (item.fileName || "Resume")
        .replace(/\.[^.]+$/, "")
        .replace(/[^A-Za-z0-9._-]+/g, "_");
      await downloadProtectedPdf(
        `/analyses/${item._id}/report`,
        `ResiLens_Analysis_${safeStem || "Resume"}.pdf`
      );
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to generate PDF report."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setErrorMsg("");
    try {
      await apiFetch(`/analyses/${pendingDelete._id}`, { method: "DELETE" });
      setHistory((prev) =>
        prev.filter((item) => item._id !== pendingDelete._id)
      );
      setPendingDelete(null);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to delete analysis record."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-contrast)]" />
      </div>
    );
  }

  return (
    <AppShell
      title="Analysis History"
      subtitle="Your private, user-isolated resume screening archive"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchHistory()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C6B4A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#14563A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Analysis</span>
          </button>
        </div>
      }
    >
      {/* Controls Bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by resume filename..."
            aria-label="Search history by filename"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1C6B4A] focus:outline-none focus:ring-2 focus:ring-[#1C6B4A]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter records"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as typeof filterType)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[#1C6B4A] focus:outline-none"
          >
            <option value="all">All records</option>
            <option value="jd">JD-Matched (Phase 3)</option>
            <option value="legacy">Legacy records</option>
            <option value="standard">Standard mode</option>
            <option value="deep">Deep mode</option>
          </select>

          <select
            aria-label="Sort records"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[#1C6B4A] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="score">Highest compatibility</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <h2 className="hero-title mt-4 text-3xl font-normal">
            {history.length === 0
              ? "No analysis history yet"
              : "No matching records found"}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {history.length === 0
              ? "Run your first resume screening on the Dashboard to see it here."
              : "Try adjusting your search query or filter criteria."}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredHistory.map((item) => (
            <div
              key={item._id}
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--brand-border)] lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="truncate hero-title text-2xl font-medium text-[var(--text-primary)] max-w-md">
                    {item.fileName || "Resume"}
                  </h3>
                  {item.isLegacyRecord && (
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      Legacy Record
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>{item.time || "N/A"}</span>
                  <span className="capitalize">
                    Mode: {item.analysisMode || "standard"}
                  </span>
                  <span>
                    {item.matchedSkills?.length || 0} matched ·{" "}
                    {item.missingSkills?.length || 0} missing skills
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-5 lg:justify-end">
                <div className="flex items-center gap-6">
                  <div>
                    <p className="mono-font text-lg font-semibold text-[var(--text-primary)]">
                      {item.isLegacyRecord
                        ? typeof (item.modelProbability ?? item.confidence) ===
                          "number"
                          ? `${item.modelProbability ?? item.confidence}%`
                          : "N/A"
                        : typeof item.overallScore === "number"
                        ? `${item.overallScore}%`
                        : "Unavailable"}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {item.isLegacyRecord ? "Legacy Score" : "JD Match"}
                    </p>
                  </div>

                  <div>
                    <p className="mono-font text-lg font-semibold text-[var(--text-primary)]">
                      {typeof item.skillsMatch === "number"
                        ? `${item.skillsMatch}%`
                        : "Unavailable"}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Skills
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenResult(item)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1C6B4A] px-4 py-2 text-xs font-medium text-white hover:bg-[#14563A]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadReport(item)}
                    disabled={downloadingId === item._id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3.5 py-2 text-xs font-medium text-[var(--brand-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {downloadingId === item._id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" />
                    )}
                    <span>{downloadingId === item._id ? "PDF..." : "PDF Report"}</span>
                  </button>

                  {item.hasResumeFile && (
                    <button
                      type="button"
                      onClick={() => void handleOpenResume(item._id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPendingDelete(item)}
                    aria-label={`Delete ${item.fileName}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <h2
              id="delete-dialog-title"
              className="hero-title text-2xl font-medium"
            >
              Delete analysis record?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              This will permanently remove{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {pendingDelete.fileName}
              </span>{" "}
              and its stored resume file from your workspace.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
