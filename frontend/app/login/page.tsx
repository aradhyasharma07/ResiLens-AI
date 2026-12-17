"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { AuthUser, isAuthenticated, setAuthSession } from "../lib/auth";
import {
  FirebaseAuthError,
  FirebaseConfigError,
  isFirebaseConfigured,
  signInWithFirebaseGoogle,
  signOutFirebase,
} from "../lib/firebase";
import { useTheme } from "../components/ThemeProvider";
import AuthBackground from "../components/backgrounds/AuthBackground";

function GoogleGIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();
  const firebaseReady = isFirebaseConfigured();

  const [isSignup, setIsSignup] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) {
      router.replace("/dashboard");
    }
  }, [router]);

  const busy = loading || googleLoading;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    setMessage("");
    setIsError(false);

    if (isSignup && fullName.trim().length < 2) {
      setMessage("Full name must be at least 2 characters.");
      setIsError(true);
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setMessage("Please enter a valid email address.");
      setIsError(true);
      return;
    }

    if (isSignup && password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      setIsError(true);
      return;
    }

    if (!isSignup && !password) {
      setMessage("Please enter your password.");
      setIsError(true);
      return;
    }

    setLoading(true);
    const endpoint = isSignup ? "/signup" : "/login";
    const payload = isSignup
      ? { name: fullName.trim(), email: email.trim(), password }
      : { email: email.trim(), password };

    try {
      const data = await apiFetch<{
        message: string;
        access_token: string;
        user: AuthUser;
      }>(endpoint, {
        method: "POST",
        auth: false,
        body: JSON.stringify(payload),
      });

      setAuthSession(data.access_token, data.user);
      setMessage(
        data.message ||
          (isSignup ? "Account created successfully" : "Login successful")
      );
      setIsError(false);
      router.push("/dashboard");
    } catch (err) {
      setMessage(
        err instanceof ApiError
          ? err.message
          : "Unable to connect to authentication server."
      );
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setMessage("");
    setIsError(false);

    if (!firebaseReady) {
      setMessage(
        "Google Sign-In is not configured. Missing Firebase environment variables."
      );
      setIsError(true);
      return;
    }

    setGoogleLoading(true);
    try {
      const idToken = await signInWithFirebaseGoogle();

      const data = await apiFetch<{
        message: string;
        access_token: string;
        user: AuthUser;
      }>("/google-login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ idToken }),
      });

      setAuthSession(data.access_token, data.user);
      router.push("/dashboard");
    } catch (err) {
      // Ensure Firebase does not retain a half-authenticated session if backend rejected
      await signOutFirebase();
      if (
        err instanceof FirebaseConfigError ||
        err instanceof FirebaseAuthError ||
        err instanceof ApiError
      ) {
        setMessage(err.message);
      } else {
        setMessage("Unable to complete Google authentication.");
      }
      setIsError(true);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to home</span>
          </Link>

          <Link
            href="/"
            className="luxury-font text-2xl text-[var(--text-primary)]"
          >
            ResiLens<span className="text-[var(--brand-contrast)]">.AI</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Split Auth Card */}
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl lg:grid-cols-12">
          {/* Left Branding Panel with Silk WebGL2 */}
          <div className="hero-section auth-silk-fallback p-8 sm:p-10 text-white lg:col-span-5 flex flex-col justify-between min-h-[200px] lg:min-h-[560px]">
            <AuthBackground />

            <div className="hero-content">
              <div className="luxury-font text-3xl text-white drop-shadow-xs">
                ResiLens<span className="text-[#B6F5D9]">.AI</span>
              </div>

              <h1 className="hero-title mt-6 lg:mt-14 text-3xl lg:text-4xl font-normal italic leading-snug text-white drop-shadow-xs">
                &ldquo;Screening is not about filtering people out — it&apos;s
                about finding the right one.&rdquo;
              </h1>
              <p className="mt-3 text-xs lg:text-sm text-[#D6F7E7]/90">
                — ResiLens AI Decision-Support Philosophy
              </p>
            </div>

            <div className="hero-content hidden lg:block space-y-3 text-xs text-[#E5FAF0]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#B6F5D9] shrink-0" />
                <span>JWT-secured &amp; user-isolated workspace</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#B6F5D9] shrink-0" />
                <span>Genuine skill gap &amp; JD compatibility analysis</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#B6F5D9] shrink-0" />
                <span>Context-aware AI recruiter assistant</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10 lg:col-span-7 bg-[var(--bg-surface)]">
            <div className="mx-auto max-w-md">
              <h2 className="hero-title text-4xl font-normal text-[var(--text-primary)]">
                {isSignup ? "Create account" : "Welcome back"}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {isSignup
                  ? "Set up your private ResiLens AI screening workspace"
                  : "Sign in to your ResiLens AI workspace"}
              </p>

              {/* Mode Switcher */}
              <div className="mt-6 mb-6 grid grid-cols-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setIsSignup(false);
                    setMessage("");
                  }}
                  className={`rounded-full py-2.5 text-xs font-medium transition-colors ${
                    !isSignup
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setIsSignup(true);
                    setMessage("");
                  }}
                  className={`rounded-full py-2.5 text-xs font-medium transition-colors ${
                    isSignup
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                {isSignup && (
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Full name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      required
                      placeholder="Alex Rivera"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1C6B4A] focus:outline-none focus:ring-2 focus:ring-[#1C6B4A]/20"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1C6B4A] focus:outline-none focus:ring-2 focus:ring-[#1C6B4A]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      required
                      placeholder={
                        isSignup ? "Minimum 8 characters" : "Enter your password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1C6B4A] focus:outline-none focus:ring-2 focus:ring-[#1C6B4A]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {message && (
                  <div
                    role="alert"
                    className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                      isError
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {isError ? (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-5 py-3 text-sm font-medium text-white shadow-sm hover:from-[#14563A] hover:to-[#1C6B4A] disabled:cursor-not-allowed disabled:opacity-60 transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {isSignup ? "Creating account..." : "Signing in..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>{isSignup ? "Create account" : "Sign in"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Firebase Google Sign-In */}
              <div className="mt-6">
                <div className="relative mb-5 flex items-center">
                  <div className="flex-1 border-t border-[var(--border-subtle)]" />
                  <span className="px-3 text-xs text-[var(--text-muted)]">
                    or continue with
                  </span>
                  <div className="flex-1 border-t border-[var(--border-subtle)]" />
                </div>

                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-app)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] shadow-xs transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
                >
                  {googleLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-contrast)]" />
                      <span>Connecting to Google...</span>
                    </>
                  ) : (
                    <>
                      <GoogleGIcon />
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>

                {!firebaseReady && (
                  <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                    Configure <code className="mono-font">NEXT_PUBLIC_FIREBASE_*</code>{" "}
                    variables in <code className="mono-font">.env.local</code> to enable
                    Google Sign-In.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
