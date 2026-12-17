"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  History,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  X,
  XCircle,
} from "lucide-react";
import { isAuthenticated } from "./lib/auth";
import { useTheme } from "./components/ThemeProvider";
import LandingBackground from "./components/backgrounds/LandingBackground";

function RevealBlock({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (motion) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      setVisible(true);
      return;
    }

    setVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [signedIn, setSignedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setSignedIn(isAuthenticated());
  }, []);

  const primaryHref = signedIn ? "/dashboard" : "/login";

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/88 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="luxury-font text-[2rem] leading-none text-[var(--text-primary)] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
          >
            ResiLens<span className="text-[var(--brand-contrast)]">.AI</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-medium text-[var(--text-secondary)] md:flex"
          >
            <a
              href="#capabilities"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              How it works
            </a>
            <a
              href="#responsible-use"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Responsible AI
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {!signedIn && (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={() => router.push(primaryHref)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:from-[#14563A] hover:to-[#1C6B4A] transition-all active:scale-[0.98]"
            >
              <span>{signedIn ? "Open Dashboard" : "Get started"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle mobile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-3 md:hidden">
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[var(--text-secondary)]"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[var(--text-secondary)]"
            >
              How it works
            </a>
            <a
              href="#responsible-use"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[var(--text-secondary)]"
            >
              Responsible AI
            </a>
            <div className="pt-2 flex gap-2">
              {!signedIn && (
                <Link
                  href="/login"
                  className="flex-1 text-center rounded-full border border-[var(--border-subtle)] py-2 text-sm font-medium"
                >
                  Sign in
                </Link>
              )}
              <button
                type="button"
                onClick={() => router.push(primaryHref)}
                className="flex-1 rounded-full bg-[#1C6B4A] py-2 text-sm font-medium text-white"
              >
                {signedIn ? "Dashboard" : "Get started"}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Theme-Matched WebGL2 Background */}
      <section className="hero-section border-b border-[var(--border-subtle)]">
        <LandingBackground />

        <div className="hero-content mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-border)] bg-[var(--bg-surface)]/85 px-3.5 py-1.5 text-xs font-medium text-[var(--brand-contrast)] backdrop-blur-sm shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Explainable Resume Intelligence</span>
              </div>

              <h1 className="hero-title mt-6 text-5xl font-normal leading-[1.03] text-[var(--text-primary)] sm:text-6xl lg:text-[4rem]">
                Find the right talent.{" "}
                <span className="italic text-[var(--brand-contrast)]">
                  See the evidence.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Compare resumes against your job requirements, uncover skill
                gaps, and make more informed recruitment decisions with
                explainable AI.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => router.push(primaryHref)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-7 py-3.5 text-sm font-medium text-white shadow-md transition-all hover:from-[#14563A] hover:to-[#1C6B4A] hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <span>{signedIn ? "Analyze a Resume" : "Start Screening"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <a
                  href="#workflow"
                  className="inline-flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-7 py-3.5 text-sm font-medium text-[var(--text-primary)] backdrop-blur-sm hover:bg-[var(--bg-surface)] transition-colors"
                >
                  Explore Workflow
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
                  PDF, DOCX &amp; TXT parsing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
                  Matched &amp; missing skills
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
                  Private user history
                </span>
              </div>
            </div>

            {/* Right: Layered Product Preview */}
            <div className="lg:col-span-6 animate-fade-up-1 relative">
              <div className="animate-float-gentle rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-5 backdrop-blur-md shadow-[0_28px_70px_-18px_rgba(14,45,32,0.2)] dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.65)] sm:p-6">
                {/* Preview Top Bar */}
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        Backend_Engineer_Resume.pdf
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Illustrative Sample Preview · Deep Mode
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-contrast)]">
                    Illustrative
                  </span>
                </div>

                {/* Score Ring + Weighted Bars */}
                <div className="mt-5 grid items-center gap-5 sm:grid-cols-12">
                  <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-subtle)]/80 p-4">
                    <div className="relative h-32 w-32">
                      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="var(--border-strong)"
                          strokeWidth="9"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="var(--brand-contrast)"
                          strokeWidth="9"
                          strokeLinecap="round"
                          strokeDasharray="314"
                          strokeDashoffset="96"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="mono-font text-2xl font-semibold text-[var(--text-primary)]">
                          69.4%
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          JD Match
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-3.5">
                    {[
                      { label: "Skills Match (50%)", value: "80%", width: "80%" },
                      { label: "Textual Overlap (30%)", value: "31%", width: "31%" },
                      { label: "Experience Evidence (20%)", value: "100%", width: "100%" },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-[var(--text-secondary)]">
                            {row.label}
                          </span>
                          <span className="mono-font font-medium text-[var(--text-primary)]">
                            {row.value}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#176B47] to-[#34B37D]"
                            style={{ width: row.width }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Matched vs Missing */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/85 p-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-contrast)]">
                      Matched Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {["Python", "FastAPI", "PostgreSQL", "Docker"].map(
                        (skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand-contrast)]"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {skill}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/85 p-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      Missing JD Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        <XCircle className="h-3 w-3" />
                        Kubernetes
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                      Flagged for technical screening
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento-Grid Feature Showcase */}
      <section
        id="capabilities"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <RevealBlock>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end mb-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-contrast)]">
                Capabilities
              </p>
              <h2 className="hero-title mt-2 text-4xl font-normal leading-tight sm:text-5xl">
                Every score backed by{" "}
                <span className="italic text-[var(--brand-contrast)]">
                  verifiable evidence
                </span>
                .
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Built around transparent NLP matching, curated taxonomy checks,
              and evidence-based AI feedback—so recruiters see the reasoning
              behind every evaluation.
            </p>
          </div>
        </RevealBlock>

        {/* Varied Bento Grid */}
        <div className="grid gap-5 md:grid-cols-6">
          {/* 1. Resume-to-JD Matching (Wide) */}
          <RevealBlock className="md:col-span-4">
            <div className="h-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-md">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                    <Target className="h-4 w-4" />
                  </div>
                  <h3 className="hero-title text-2xl font-medium">
                    Resume-to-JD Matching
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
                    Computes TF-IDF lexical cosine similarity between each
                    resume and your exact job description, keeping lexical
                    overlap clearly separate from legacy classification.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-[var(--bg-subtle)]/80 p-3.5 text-xs">
                  <span className="text-[var(--text-muted)]">Resume Text</span>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    PDF · DOCX Tables · TXT
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--brand-soft)] p-3.5 text-xs">
                  <span className="text-[var(--brand-contrast)]">TF-IDF Cosine</span>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    Lexical Alignment
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-subtle)]/80 p-3.5 text-xs">
                  <span className="text-[var(--text-muted)]">Target JD</span>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    Required vs Preferred
                  </p>
                </div>
              </div>
            </div>
          </RevealBlock>

          {/* 2. Matched & Missing Skills */}
          <RevealBlock className="md:col-span-2">
            <div className="h-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-md">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                <FileSearch className="h-4 w-4" />
              </div>
              <h3 className="hero-title text-2xl font-medium">
                Skill Boundary Precision
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Curated taxonomy extraction distinguishes technologies cleanly:
              </p>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-[var(--bg-app)] px-3 py-2">
                  <span className="mono-font">Java ≠ JavaScript</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[var(--bg-app)] px-3 py-2">
                  <span className="mono-font">React ≠ React Native</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-contrast)]" />
                </div>
              </div>
            </div>
          </RevealBlock>

          {/* 3. Explainable Scoring */}
          <RevealBlock className="md:col-span-2">
            <div className="h-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-md">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                <Layers className="h-4 w-4" />
              </div>
              <h3 className="hero-title text-2xl font-medium">
                Explainable Weights
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                50% skills, 30% similarity, and 20% experience—automatically
                rebalanced when metrics are unavailable.
              </p>
              <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div className="bg-[#176B47] w-1/2" title="Skills 50%" />
                <div className="bg-[#2D9E6E] w-[30%]" title="Similarity 30%" />
                <div className="bg-[#83C8A3] w-[20%]" title="Experience 20%" />
              </div>
            </div>
          </RevealBlock>

          {/* 4. AI Recruiter Feedback */}
          <RevealBlock className="md:col-span-2">
            <div className="h-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-md">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="hero-title text-2xl font-medium">
                Standard &amp; Deep Modes
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                PII-redacted AI feedback highlights strengths, skill gaps, and
                human-review questions—with deterministic fallback built in.
              </p>
            </div>
          </RevealBlock>

          {/* 5. Private Analysis History */}
          <RevealBlock className="md:col-span-2">
            <div className="h-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-md">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                <History className="h-4 w-4" />
              </div>
              <h3 className="hero-title text-2xl font-medium">
                Private History &amp; GridFS
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                JWT authentication, verified Google Sign-In, user-isolated
                MongoDB records, and private GridFS document storage.
              </p>
            </div>
          </RevealBlock>

          {/* 6. Context-Aware Recruiter Assistant (Full Width Accent Card) */}
          <RevealBlock className="md:col-span-6">
            <div className="rounded-3xl border border-[var(--brand-border)] bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-contrast)]">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <h3 className="hero-title text-2xl sm:text-3xl font-medium">
                  Context-Aware Recruiter Assistant
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Ask follow-up questions about any evaluation. The backend
                  loads only your authenticated analysis record by ID and keeps
                  conversation history bounded.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-xs space-y-2 max-w-sm w-full">
                <div className="ml-auto w-fit rounded-xl bg-[#1C6B4A] px-3 py-2 text-white">
                  What interview questions should I ask?
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-secondary)]">
                  Focus on Kubernetes deployment experience and production
                  FastAPI scaling to verify the missing JD skill.
                </div>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Three-Step Connected Workflow */}
      <section
        id="workflow"
        className="border-y border-[var(--border-subtle)] bg-[#10261E] text-[#F4F7F5] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <RevealBlock>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center mb-14">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#50E3A4]">
                  Workflow
                </p>
                <h2 className="hero-title mt-2 text-4xl font-normal leading-tight sm:text-5xl">
                  From upload to{" "}
                  <span className="italic text-[#50E3A4]">
                    defensible decision support
                  </span>
                  .
                </h2>
              </div>
              <blockquote className="lg:col-span-5 border-l-2 border-[#50E3A4] pl-5 text-sm italic text-[#C5D8CE] sm:text-base">
                &ldquo;Screening is not about filtering people out — it&apos;s
                about surfacing clear evidence for thoughtful human review.&rdquo;
              </blockquote>
            </div>
          </RevealBlock>

          <div className="relative grid gap-6 md:grid-cols-3">
            <div className="hidden md:block absolute top-9 left-[16%] right-[16%] h-px bg-white/15" />
            {[
              {
                step: "01",
                title: "Upload Candidate Resume",
                desc: "Drop PDF, DOCX (paragraphs and tables), or TXT documents up to 10 MB with content verification.",
              },
              {
                step: "02",
                title: "Add Job Requirements",
                desc: "Paste your target job description and choose Standard or Deep AI feedback depth.",
              },
              {
                step: "03",
                title: "Inspect & Verify",
                desc: "Review matched/missing skills, score weights, experience evidence, and chat with ResiLens Assistant.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-3xl border border-white/12 bg-white/[0.04] p-6 backdrop-blur-xs"
              >
                <span className="mono-font relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#50E3A4]/50 bg-[#0D2119] text-xs font-semibold text-[#50E3A4]">
                  {item.step}
                </span>
                <h3 className="hero-title mt-4 text-2xl font-normal text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B6C8BE]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Responsible AI & Closing Gradient CTA */}
      <section
        id="responsible-use"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <RevealBlock>
          <div className="rounded-3xl border border-[var(--brand-border)] bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-[var(--brand-soft)] p-7 sm:p-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand-contrast)]">
                <ShieldCheck className="h-4 w-4" />
                <span>Responsible AI Decision Support</span>
              </div>
              <h2 className="hero-title mt-2 text-3xl font-normal sm:text-4xl">
                Built to assist human reviewers, never replace them.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Compatibility scores are heuristic indicators derived from
                curated skill matching, TF-IDF textual overlap, and explicit
                experience evidence. Legacy ML classifier scores are displayed
                separately and are not calibrated probabilities of hiring
                success.
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push(primaryHref)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-7 py-3.5 text-sm font-medium text-white shadow-md hover:from-[#14563A] hover:to-[#1C6B4A] transition-all"
            >
              <span>{signedIn ? "Open Workspace" : "Create Free Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </RevealBlock>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <Link
            href="/"
            className="luxury-font text-2xl text-[var(--text-primary)]"
          >
            ResiLens<span className="text-[var(--brand-contrast)]">.AI</span>
          </Link>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#capabilities" className="hover:text-[var(--text-primary)]">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-[var(--text-primary)]">
              Workflow
            </a>
            <a
              href="#responsible-use"
              className="hover:text-[var(--text-primary)]"
            >
              Responsible Use
            </a>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Sign in
            </Link>
          </div>

          <p>© 2026 ResiLens AI</p>
        </div>
      </footer>
    </div>
  );
}
