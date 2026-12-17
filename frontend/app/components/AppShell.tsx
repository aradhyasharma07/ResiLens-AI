"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  User,
  X,
} from "lucide-react";
import { AuthUser, getStoredUser, logoutSession } from "../lib/auth";
import { useTheme } from "./ThemeProvider";

type AppShellProps = {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
};

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Results", href: "/results", icon: FileCheck2 },
  { label: "History", href: "/history", icon: History },
  { label: "Profile", href: "/profile", icon: User },
];

const SIDEBAR_COLLAPSED_KEY = "resilens-sidebar-collapsed";

export default function AppShell({
  title,
  subtitle,
  actions,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
    const savedCollapsed = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (savedCollapsed === "1") {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      return next;
    });
  };

  const handleLogout = async () => {
    await logoutSession();
    router.push("/login");
  };

  const handleNewAnalysis = () => {
    router.push("/dashboard");
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "RL";

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-surface)] border-r border-[var(--border-subtle)]">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
          <Link
            href="/"
            className="flex items-center gap-2 overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
          >
            {collapsed && !isMobile ? (
              <span className="luxury-font text-2xl text-[var(--text-primary)]">
                R<span className="text-[var(--brand-contrast)]">.</span>
              </span>
            ) : (
              <span className="luxury-font text-[1.75rem] leading-none text-[var(--text-primary)] whitespace-nowrap">
                ResiLens
                <span className="text-[var(--brand-contrast)]">.AI</span>
              </span>
            )}
          </Link>

          {!isMobile && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* New Analysis CTA */}
        <div className="p-3.5">
          <button
            type="button"
            onClick={handleNewAnalysis}
            className={`flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] px-3.5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:from-[#14563A] hover:to-[#1C6B4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A] focus-visible:ring-offset-2 ${
              collapsed && !isMobile ? "px-2" : ""
            }`}
            title="New Analysis"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>New Analysis</span>}
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="space-y-1 px-3 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const normalizedPath = (pathname || "/").replace(/\/+$/, "") || "/";
            const active = normalizedPath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A] ${
                  active
                    ? "bg-[var(--brand-soft)] text-[var(--brand-contrast)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {(!collapsed || isMobile) && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Theme + Account */}
      <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A] ${
            collapsed && !isMobile ? "justify-center px-2" : ""
          }`}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4 w-4 shrink-0 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" />
          )}
          {(!collapsed || isMobile) && (
            <span>{resolvedTheme === "dark" ? "Light mode" : "Dark mode"}</span>
          )}
        </button>

        <div
          className={`flex items-center gap-2.5 rounded-xl bg-[var(--bg-subtle)]/80 p-2.5 ${
            collapsed && !isMobile ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href="/profile"
            className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
          >
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C6B4A] text-xs font-semibold text-white">
                {initials}
              </div>
            )}
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {user?.name || "Recruiter"}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {user?.email || ""}
                </p>
              </div>
            )}
          </Link>

          {(!collapsed || isMobile) && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] workspace-ambient">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ${
          collapsed ? "w-[74px]" : "w-[244px]"
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="hero-title truncate text-2xl font-medium text-[var(--text-primary)] sm:text-[1.7rem] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-[var(--text-muted)] sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:hidden"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
