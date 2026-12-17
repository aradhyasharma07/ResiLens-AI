import type { Metadata } from "next";
import Script from "next/script";
import {
  Cormorant_Garamond,
  Outfit,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./components/ThemeProvider";
import RecruiterAssistantChatbot from "./components/RecruiterAssistantChatbot";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-outfit",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "ResiLens AI — Intelligent Resume Screening",
  description:
    "Explainable resume-to-job-description compatibility analysis, skill gap detection, and AI recruiter assistance.",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('resilens-theme');
    var dark = t === 'dark' || ((!t || t === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${cormorant.variable} ${outfit.variable} ${jetbrainsMono.variable} min-h-screen antialiased bg-[var(--bg-app)] text-[var(--text-primary)]`}
      >
        <Script id="resilens-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          {children}
          <RecruiterAssistantChatbot />
        </ThemeProvider>
      </body>
    </html>
  );
}
