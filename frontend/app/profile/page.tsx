"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { ThemePreference, useTheme } from "../components/ThemeProvider";
import { apiFetch } from "../lib/api";
import {
  AuthUser,
  getAccessToken,
  getStoredUser,
  isAuthenticated,
  logoutSession,
  setAuthSession,
} from "../lib/auth";

export default function ProfilePage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [totalAnalyses, setTotalAnalyses] = useState(0);
  const [avgCompatibility, setAvgCompatibility] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setUser(getStoredUser());
    setAuthReady(true);
    void loadProfileAndStats();
  }, [router]);

  const loadProfileAndStats = async () => {
    try {
      const [me, stats] = await Promise.all([
        apiFetch<AuthUser>("/me"),
        apiFetch<{ totalAnalyses: number; averageCompatibility: number | null }>(
          "/stats"
        ),
      ]);
      setUser(me);
      const token = getAccessToken();
      if (token) setAuthSession(token, me);
      setTotalAnalyses(stats.totalAnalyses || 0);
      setAvgCompatibility(stats.averageCompatibility ?? null);
    } catch {
      // 401 handled by apiFetch
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    router.push("/login");
  };

  if (!authReady || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-contrast)]" />
      </div>
    );
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "RL";

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your account details, theme preferences, and active session"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Identity Card */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 text-center">
          {user.picture ? (
            <img
              src={user.picture}
              alt={user.name}
              className="mx-auto h-24 w-24 rounded-full object-cover border border-[var(--border-subtle)]"
            />
          ) : (
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#1C6B4A] text-3xl font-semibold text-white">
              {initials}
            </div>
          )}

          <h2 className="hero-title mt-5 text-3xl font-normal">
            {user.name}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {user.email}
          </p>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3.5 py-1 text-xs font-medium text-[var(--brand-contrast)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{user.loginType} Auth</span>
          </div>
        </section>

        {/* Details & Preferences */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h3 className="hero-title text-2xl font-medium mb-4">
              Account Information
            </h3>
            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Full Name</dt>
                <dd className="mt-1 font-medium">{user.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Email Address
                </dt>
                <dd className="mt-1 font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Joined</dt>
                <dd className="mt-1 font-medium">{user.joinedAt}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Authentication Provider
                </dt>
                <dd className="mt-1 font-medium">{user.loginType}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h3 className="hero-title text-2xl font-medium mb-4">
              Workspace Summary
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
                <p className="text-xs text-[var(--text-muted)]">
                  Total Resumes Analyzed
                </p>
                <p className="mt-1 hero-title text-3xl font-normal">
                  {totalAnalyses}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
                <p className="text-xs text-[var(--text-muted)]">
                  Average JD Compatibility
                </p>
                <p className="mt-1 hero-title text-3xl font-normal">
                  {avgCompatibility != null ? `${avgCompatibility}%` : "Unavailable"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h3 className="hero-title text-2xl font-medium mb-1">
              Appearance
            </h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Choose how ResiLens AI looks on this device.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "light", label: "Light", icon: Sun },
                  { id: "dark", label: "Dark", icon: Moon },
                  { id: "system", label: "System", icon: Monitor },
                ] as Array<{
                  id: ThemePreference;
                  label: string;
                  icon: typeof Sun;
                }>
              ).map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#1C6B4A] bg-[var(--brand-soft)] text-[var(--brand-contrast)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="hero-title text-2xl font-medium">Session</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Signing out clears your JWT token and cached analysis session.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
