"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import { apiFetch, ApiError } from "../lib/api";
import { AuthUser, setAuthSession } from "../lib/auth";

import {
  FiEye,
  FiEyeOff,
} from "react-icons/fi";

export default function LoginPage() {

  const router = useRouter();

  const [isSignup, setIsSignup] =
    useState(false);

  const [fullName, setFullName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [isError, setIsError] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const handleAuth = async () => {

    setMessage("");

    setIsError(false);

    if (isSignup && fullName.trim().length < 2) {
      setMessage("Full name must be at least 2 characters.");
      setIsError(true);
      return;
    }

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      setIsError(true);
      return;
    }

    if (isSignup && password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      setIsError(true);
      return;
    }

    setLoading(true);

    const endpoint = isSignup ? "/signup" : "/login";

    const payload = isSignup
      ? {
          name: fullName.trim(),
          email: email.trim(),
          password,
        }
      : {
          email: email.trim(),
          password,
        };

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
      setMessage(data.message || (isSignup ? "Account created successfully" : "Login successful"));
      setIsError(false);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setMessage(err.message);
      } else {
        setMessage("Unable to connect to authentication server.");
      }
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (
    credentialResponse: CredentialResponse
  ) => {
    setMessage("");
    setIsError(false);

    if (!credentialResponse.credential) {
      setMessage("Google authentication did not return a credential.");
      setIsError(true);
      return;
    }

    try {
      const data = await apiFetch<{
        message: string;
        access_token: string;
        user: AuthUser;
      }>("/google-login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          credential: credentialResponse.credential,
        }),
      });

      setAuthSession(data.access_token, data.user);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setMessage(err.message);
      } else {
        setMessage("Google authentication failed.");
      }
      setIsError(true);
    }
  };

  return (

    <main className="min-h-screen bg-[#F7F5F0]">

      <nav className="w-full border-b border-black/5 bg-[#F7F5F0]/95 backdrop-blur-md sticky top-0 z-50">

        <div className="max-w-[1400px] mx-auto px-8 py-5 flex items-center justify-between">

          <div
            onClick={() =>
              router.push("/")
            }
            className="text-[38px] luxury-font cursor-pointer"
          >
            ResiLens
            <span className="text-[#176B47]">
              .AI
            </span>
          </div>

        </div>

      </nav>

      <section className="grid lg:grid-cols-2 min-h-[calc(100vh-88px)]">

        <div className="bg-black text-white p-16 flex flex-col justify-between relative overflow-hidden">

          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,#176B47,transparent_35%),radial-gradient(circle_at_bottom_right,#176B47,transparent_30%)]"></div>

          <div className="relative z-10">

            <div className="text-[34px] luxury-font mb-20">
              ResiLens
              <span className="text-[#176B47]">
                .AI
              </span>
            </div>

            <h1 className="text-[56px] leading-tight hero-title italic max-w-xl">

              “Screening is not about filtering people out
              <br />
              — it's about finding the right one.”

            </h1>

            <p className="mt-8 text-[#B8B8B8] text-lg">
              — ResiLens AI Philosophy
            </p>

          </div>

          <div className="relative z-10 space-y-5 text-[#D6D6D6] text-[15px]">

            <p>
              • Analyze resumes in under 3 seconds
            </p>

            <p>
              • Match candidates to your exact JD
            </p>

            <p>
              • Track and compare across a dashboard
            </p>

            <p>
              • Powered by AI + NLP
            </p>

          </div>

        </div>

        <div className="flex items-center justify-center px-10 py-16">

          <div className="w-full max-w-[520px]">

            <h2 className="text-[58px] hero-title leading-none mb-3">
              Welcome back
            </h2>

            <p className="text-[#7A746B] text-lg mb-10">

              Sign in to your ResiLens AI workspace

            </p>

            <div className="bg-[#ECE8DF] rounded-full p-1 flex mb-10">

              <button
                onClick={() =>
                  setIsSignup(false)
                }
                className={`flex-1 py-4 rounded-full text-sm font-medium cursor-pointer ${
                  !isSignup
                    ? "bg-white shadow-sm"
                    : "text-[#7A746B]"
                }`}
              >
                Sign in
              </button>

              <button
                onClick={() =>
                  setIsSignup(true)
                }
                className={`flex-1 py-4 rounded-full text-sm font-medium cursor-pointer ${
                  isSignup
                    ? "bg-white shadow-sm"
                    : "text-[#7A746B]"
                }`}
              >
                Create account
              </button>

            </div>

            {isSignup && (

              <div className="mb-5">

                <label className="block text-sm mb-2">
                  Full name
                </label>

                <input
                  type="text"
                  placeholder="Your name"
                  value={fullName}
                  onChange={(e) =>
                    setFullName(
                      e.target.value
                    )
                  }
                  className="w-full rounded-[20px] border border-[#DDD7CD] bg-white px-5 py-4 outline-none"
                />

              </div>
            )}

            <div className="mb-5">

              <label className="block text-sm mb-2">
                Email address
              </label>

              <input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) =>
                  setEmail(
                    e.target.value
                  )
                }
                className="w-full rounded-[20px] border border-[#DDD7CD] bg-white px-5 py-4 outline-none"
              />

            </div>

            <div className="mb-4">

              <label className="block text-sm mb-2">
                Password
              </label>

              <div className="relative">

                <input
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder={
                    isSignup
                      ? "Create a strong password"
                      : "••••••••"
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(
                      e.target.value
                    )
                  }
                  className="w-full rounded-[20px] border border-[#DDD7CD] bg-white px-5 py-4 pr-14 outline-none"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                  className="absolute right-5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {
                    showPassword

                    ? <FiEyeOff size={20} />

                    : <FiEye size={20} />
                  }
                </button>

              </div>

            </div>

            <div className="mb-6"></div>

            {message && (

              <p
                className={`mb-5 ${
                  isError
                    ? "text-red-500"
                    : "text-green-600"
                }`}
              >
                {message}
              </p>
            )}

            <button
              onClick={handleAuth}
              disabled={loading}
              className={`w-full py-4 rounded-full text-white text-lg font-medium cursor-pointer ${
                isSignup
                  ? "bg-[#176B47]"
                  : "bg-black"
              }`}
            >
              {
                loading

                ? (
                    isSignup
                    ? "Creating..."
                    : "Signing in..."
                  )

                : (
                    isSignup
                    ? "Create account →"
                    : "Sign in →"
                  )
              }
            </button>

            <div className="mt-8">

              <div className="flex items-center gap-4 mb-6">

                <div className="flex-1 h-[1px] bg-[#E5DED3]"></div>

                <p className="text-sm text-[#9C958C]">
                  or
                </p>

                <div className="flex-1 h-[1px] bg-[#E5DED3]"></div>

              </div>

              <div className="flex justify-center">

                <GoogleLogin
                  onSuccess={
                    handleGoogleSuccess
                  }
                  onError={() => {

                    setMessage(
                      "Google authentication failed"
                    );

                    setIsError(true);
                  }}
                  theme="outline"
                  size="large"
                  text="continue_with"
                  shape="rectangular"
                />

              </div>

            </div>

            <p className="text-center mt-8 text-sm text-[#7A746B]">

              {
                isSignup

                ? "Already have an account?"

                : "Don't have an account?"
              }

              <span
                onClick={() =>
                  setIsSignup(
                    !isSignup
                  )
                }
                className="ml-2 text-[#176B47] font-medium cursor-pointer"
              >
                {
                  isSignup
                    ? "Sign in"
                    : "Sign up free"
                }
              </span>

            </p>

          </div>

        </div>

      </section>

    </main>
  );
}