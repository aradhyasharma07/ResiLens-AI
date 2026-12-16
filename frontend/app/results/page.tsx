"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { isAuthenticated } from "../lib/auth";

export default function ResultsPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<any>(null);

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
  }, [router]);

  if (!authReady) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F8F7F4]">
        <p className="text-gray-500 text-lg">
          Checking session...
        </p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F8F7F4]">
        <p className="text-gray-500 text-lg">
          No analysis result selected.
        </p>
        <button
          onClick={() => router.push("/dashboard")}
          className="px-6 py-3 rounded-full bg-black text-white text-sm"
        >
          Analyze a resume →
        </button>
      </main>
    );
  }

  const formatMetric = (val: unknown): string =>
    typeof val === "number" ? `${val}%` : "Unavailable";

  const overallDisplay = data.isLegacyRecord
    ? formatMetric(data.modelProbability ?? data.confidence)
    : formatMetric(data.overallScore);

  const isStrongCompatibility =
    typeof data.overallScore === "number"
      ? data.overallScore >= 65
      : data.result === "Shortlisted";

  const matchedSkills: string[] = Array.isArray(data.matchedSkills)
    ? data.matchedSkills
    : [];
  const missingSkills: string[] = Array.isArray(data.missingSkills)
    ? data.missingSkills
    : [];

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

            <button onClick={() => router.push("/history")}>
              History
            </button>

            <button onClick={() => router.push("/profile")}>
              Profile
            </button>

          </div>

        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-8 py-10">

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 px-6 py-3 rounded-full border border-black/10 bg-white hover:bg-black hover:text-white transition-all duration-300"
        >
          ← Back to Dashboard
        </button>

        {/* HEADER */}
        <div className="mb-12">

          <p className="text-sm uppercase tracking-[0.2em] text-[#1C6B4A] mb-4">
            Analysis Complete
          </p>

          <h1 className="text-6xl hero-title mb-4">
            Candidate Evaluation
          </h1>

          <p className="text-lg text-gray-500">
            Full recruiter review and resume inspection
          </p>

        </div>

        <div className="grid lg:grid-cols-3 gap-8">

          {/* LEFT SIDE */}
          <div className="lg:col-span-2 space-y-8">

            {/* MAIN RESULT CARD */}
            <div className="bg-black text-white rounded-[32px] p-10">

              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <p
                  className={`text-sm ${
                    isStrongCompatibility
                      ? "text-[#2D9E6E]"
                      : "text-amber-300"
                  }`}
                >
                  {data.isLegacyRecord
                    ? "Legacy Analysis Record"
                    : typeof data.overallScore === "number"
                    ? data.overallScore >= 65
                      ? "Strong JD Compatibility"
                      : data.overallScore >= 40
                      ? "Moderate JD Compatibility"
                      : "Low JD Compatibility"
                    : "Compatibility Unavailable"}
                </p>

                {data.isLegacyRecord && (
                  <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-gray-300">
                    Legacy Record
                  </span>
                )}
              </div>

              <h2 className="text-5xl hero-title mb-4">
                {data.isLegacyRecord
                  ? data.modelPrediction || data.result || "Evaluated"
                  : typeof data.overallScore === "number"
                  ? `${data.overallScore}% JD Match`
                  : "Needs Human Review"}
              </h2>

              <p className="text-gray-300 max-w-2xl mb-6 leading-relaxed">
                {data.analysisExplanation ||
                  "Review the extracted skills, textual similarity, and experience evidence below."}
              </p>

              <p className="text-xs text-gray-400 mb-10">
                {data.disclaimer ||
                  "Automated screening metrics are heuristic decision-support indicators for human review, not an automated employment decision."}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">

                <div>
                  <h3 className="text-4xl hero-title">
                    {overallDisplay}
                  </h3>
                  <p className="text-gray-400 mt-2 text-sm">
                    {data.isLegacyRecord ? "Legacy Score" : "Overall JD Match"}
                  </p>
                </div>

                <div>
                  <h3 className="text-4xl hero-title">
                    {formatMetric(data.skillsMatch)}
                  </h3>
                  <p className="text-gray-400 mt-2 text-sm">
                    Skills Match
                  </p>
                </div>

                <div>
                  <h3 className="text-4xl hero-title">
                    {formatMetric(data.textualSimilarity)}
                  </h3>
                  <p className="text-gray-400 mt-2 text-sm">
                    Textual Similarity
                  </p>
                </div>

                <div>
                  <h3 className="text-4xl hero-title">
                    {formatMetric(data.experienceFit)}
                  </h3>
                  <p className="text-gray-400 mt-2 text-sm">
                    Experience Fit
                  </p>
                </div>

              </div>

            </div>

            {/* SKILLS BREAKDOWN */}
            <div className="bg-white rounded-[32px] border border-black/5 p-8">
              <h2 className="text-3xl hero-title mb-6">
                Skills Breakdown
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-medium text-[#1C6B4A] mb-3">
                    Matched JD Skills ({matchedSkills.length})
                  </p>
                  {matchedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1.5 rounded-full bg-[#EAF7F0] text-[#176B47] text-xs font-medium"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No matched JD taxonomy skills detected.
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-sm font-medium text-red-600 mb-3">
                    Missing JD Skills ({missingSkills.length})
                  </p>
                  {missingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1.5 rounded-full bg-[#FFF1F1] text-red-600 text-xs font-medium"
                        >
                          ✕ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No missing JD taxonomy skills detected.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* RESUME PREVIEW */}
            <div className="bg-white rounded-[32px] border border-black/5 p-8">

              <h2 className="text-3xl hero-title mb-6">
                Full Resume Preview
              </h2>

              <div className="bg-[#FAFAF7] rounded-[24px] p-8 max-h-[650px] overflow-y-auto whitespace-pre-wrap text-gray-700 leading-relaxed border border-black/5">

                {data.preview &&
                data.preview.trim() !== ""
                  ? data.preview
                  : "Resume preview could not be generated."}

              </div>

            </div>

            {/* AI FEEDBACK */}
            <div className="bg-white rounded-[32px] border border-black/5 p-8">

              <h2 className="text-3xl hero-title mb-6">
                AI Recruiter Feedback
              </h2>

              <div className="bg-[#FAFAF7] rounded-[24px] p-8 text-gray-700 leading-relaxed border border-black/5">
              {data.feedback &&
              data.feedback.trim() !== "" ? (
              
              <div className="prose max-w-none">
                <ReactMarkdown>
                  {data.feedback}
                  </ReactMarkdown>
                  
                  </div>
                  ) : (
                    "AI recruiter feedback unavailable."
                    )}
                    </div>
                    </div>
                    </div>

          {/* RIGHT SIDE */}
          <div className="space-y-8">

            {/* RESULT CARD */}
            <div className="bg-white rounded-[32px] border border-black/5 p-8">

              <h2 className="text-3xl hero-title mb-6">
                Model &amp; Record Details
              </h2>

              <p
                className={`text-xl font-medium mb-4 ${
                  isStrongCompatibility
                    ? "text-[#1C6B4A]"
                    : "text-amber-600"
                }`}
              >
                {data.modelPrediction || data.result || "Unknown"}
                {typeof (data.modelProbability ?? data.confidence) === "number"
                  ? ` (${data.modelProbability ?? data.confidence}% model prob.)`
                  : ""}
              </p>

              <p className="text-xs text-gray-500 mb-4">
                Legacy classifier output is uncalibrated and separate from JD compatibility.
              </p>

              <div className="space-y-3 text-gray-500">

                <p>
                  <strong>File:</strong>{" "}
                  {data.fileName || "Unknown Resume"}
                </p>

                <p>
                  <strong>Mode:</strong>{" "}
                  {data.analysisMode || "standard"}
                </p>

                <p>
                  <strong>Time:</strong>{" "}
                  {data.time || "N/A"}
                </p>

              </div>

            </div>

            {/* ACTIONS */}
            <div className="bg-white rounded-[32px] border border-black/5 p-8">

              <h2 className="text-3xl hero-title mb-6">
                Actions
              </h2>

              <div className="space-y-4">

                <button
                  onClick={() => router.push("/dashboard")}
                  className="w-full py-4 rounded-full bg-black text-white hover:scale-[1.02] transition-all duration-300"
                >
                  Analyze Another →
                </button>

                <button
                  onClick={() => router.push("/history")}
                  className="w-full py-4 rounded-full border border-black/10 bg-white hover:bg-black hover:text-white transition-all duration-300"
                >
                  View History
                </button>

              </div>

            </div>

          </div>

        </div>

      </section>

    </main>
  );
}