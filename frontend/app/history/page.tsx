"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, fetchProtectedBlob } from "../lib/api";
import { isAuthenticated } from "../lib/auth";

export default function HistoryPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setAuthReady(true);
    void fetchHistory();
  }, [router]);

  const fetchHistory = async () => {
    try {
      const data = await apiFetch<any[]>("/history");
      setHistory(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      if (!(error instanceof ApiError && error.status === 401)) {
        alert(error instanceof ApiError ? error.message : "Failed to fetch history");
      }
    }
    setLoading(false);
  };

  const handleOpenResult = (item: any) => {
    localStorage.setItem(
      "latestResult",
      JSON.stringify(item)
    );

    router.push("/results");
  };

  const handleOpenResume = async (analysisId: string) => {
    if (!analysisId) {
      alert("Resume file not found");
      return;
    }

    try {
      const blob = await fetchProtectedBlob(`/analyses/${analysisId}/resume`);
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
      alert(
        error instanceof ApiError
          ? error.message
          : "Original resume file is unavailable"
      );
    }
  };

  const handleDeleteAnalysis = async (analysisId: string) => {
    try {
      await apiFetch(`/analyses/${analysisId}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((item) => item._id !== analysisId));
    } catch (error) {
      alert(
        error instanceof ApiError
          ? error.message
          : "Failed to delete analysis"
      );
    }
  };

  if (!authReady) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F8F7F4]">
        <p className="text-gray-500 text-lg">Checking session...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F7F4] text-[#111110] pt-28">

      {/* NAVBAR */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#F8F7F4]/90 backdrop-blur-md border-b border-black/5">
        <div className="max-w-7xl mx-auto px-10 py-6 flex items-center justify-between">

          <div
            onClick={() => router.push("/")}
            className="text-3xl cursor-pointer luxury-font"
          >
            ResiLens
            <span className="text-[#1C6B4A]">.AI</span>
          </div>

          <div className="flex items-center gap-8 text-sm text-gray-600">
            <button onClick={() => router.push("/")}>
              Home
            </button>

            <button onClick={() => router.push("/dashboard")}>
              Analyze
            </button>

            <button onClick={() => router.push("/profile")}>
              Profile
            </button>
          </div>

        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-8 py-10">

        <p className="text-sm uppercase tracking-[0.2em] text-[#1C6B4A] mb-4">
          Candidate History
        </p>

        <h1 className="text-6xl hero-title mb-4">
          Analysis History
        </h1>

        <p className="text-lg text-gray-500 mb-12">
          View all previously analyzed resumes and recruiter decisions.
        </p>

        {loading ? (
          <p className="text-gray-500">
            Loading history...
          </p>
        ) : history.length === 0 ? (
          <p className="text-gray-500">
            No analysis history found.
          </p>
        ) : (
          <div className="space-y-6">

            {history.map((item, index) => (
              <div
                key={index}
                className="bg-white rounded-[32px] border border-black/5 p-8 shadow-sm"
              >

                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">

                  {/* LEFT */}
                  <div className="space-y-4">

                    <p className="text-2xl hero-title">
                      {item.fileName || "Resume.pdf"}
                    </p>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">

                      <p>
                        <strong>Time:</strong> {item.time}
                      </p>

                      <p>
                        <strong>Mode:</strong> {item.analysisMode || "Standard"}
                      </p>

                    </div>

                    <div className="flex flex-wrap gap-4">

                      <span
                        className={`px-4 py-2 rounded-full text-sm font-medium ${
                          item.result === "Shortlisted"
                            ? "bg-[#EAF7F0] text-[#176B47]"
                            : "bg-[#FFF1F1] text-red-500"
                        }`}
                      >
                        {item.result}
                      </span>

                      <span className="px-4 py-2 rounded-full bg-[#F5F3EE] text-sm">
                        {item.matchedSkills?.length || 0} Matched · {item.missingSkills?.length || 0} Missing
                      </span>

                      {item.isLegacyRecord && (
                        <span className="px-4 py-2 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
                          Legacy Record
                        </span>
                      )}

                    </div>

                  </div>

                  {/* RIGHT */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">

                    <div>
                      <p className="text-3xl hero-title">
                        {item.isLegacyRecord
                          ? typeof (item.modelProbability ?? item.confidence) === "number"
                            ? `${item.modelProbability ?? item.confidence}%`
                            : "N/A"
                          : typeof item.overallScore === "number"
                          ? `${item.overallScore}%`
                          : "Unavailable"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {item.isLegacyRecord ? "Legacy Score" : "JD Match"}
                      </p>
                    </div>

                    <div>
                      <p className="text-3xl hero-title">
                        {typeof item.skillsMatch === "number"
                          ? `${item.skillsMatch}%`
                          : "Unavailable"}
                      </p>
                      <p className="text-sm text-gray-500">
                        Skills Match
                      </p>
                    </div>

                    <div>
                      <p className="text-3xl hero-title">
                        {typeof item.experienceFit === "number"
                          ? `${item.experienceFit}%`
                          : "Unavailable"}
                      </p>
                      <p className="text-sm text-gray-500">
                        Experience Fit
                      </p>
                    </div>

                    {item.hasResumeFile && (
                      <button
                        onClick={() => void handleOpenResume(item._id)}
                        className="col-span-2 md:col-span-3 px-6 py-4 rounded-full border border-black/10 bg-white"
                      >
                        Open Resume PDF →
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenResult(item)}
                      className="col-span-2 md:col-span-3 mt-2 px-6 py-4 rounded-full bg-black text-white"
                    >
                      Open Full Result →
                    </button>

                    <button
                      onClick={() => void handleDeleteAnalysis(item._id)}
                      className="col-span-2 md:col-span-3 px-6 py-3 rounded-full border border-red-200 text-red-600 text-sm hover:bg-red-50"
                    >
                      Delete Record
                    </button>

                  </div>

                </div>

              </div>
            ))}

          </div>
        )}

      </section>

    </main>
  );
}