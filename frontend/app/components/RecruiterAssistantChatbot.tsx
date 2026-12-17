"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  FileText,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import MarkdownContent from "./MarkdownContent";

type MessageRole = "assistant" | "user";

type ChatMessage = {
  role: MessageRole;
  content: string;
};

type ChatApiResponse = {
  reply?: string;
  error?: string;
};

const SESSION_STORAGE_OPEN_KEY = "recruiterAssistantOpen";
const SESSION_STORAGE_MESSAGES_KEY = "recruiterAssistantMessages";

const starterMessage: ChatMessage = {
  role: "assistant",
  content:
    "Hello! I am your ResiLens Recruiter Assistant. Ask me about matched skills, missing requirements, or interview follow-up questions for the active candidate.",
};

export default function RecruiterAssistantChatbot() {
  const pathname = usePathname();
  const normalizedPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const shouldHideChatbot =
    normalizedPath === "/" ||
    normalizedPath === "/login" ||
    normalizedPath === "/login.html" ||
    normalizedPath === "/index.html";

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([starterMessage]);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    const savedOpen = sessionStorage.getItem(SESSION_STORAGE_OPEN_KEY);
    const savedMessages = sessionStorage.getItem(SESSION_STORAGE_MESSAGES_KEY);

    if (savedOpen === "1") setIsOpen(true);

    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      } catch {
        setMessages([starterMessage]);
      }
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem("latestResult");
    if (!raw) {
      setActiveFileName(null);
      return;
    }
    try {
      const parsed = JSON.parse(raw) as { fileName?: string; _id?: string };
      setActiveFileName(parsed._id && parsed.fileName ? parsed.fileName : null);
    } catch {
      setActiveFileName(null);
    }
  }, [pathname, isOpen]);

  useEffect(() => {
    sessionStorage.setItem(SESSION_STORAGE_OPEN_KEY, isOpen ? "1" : "0");
  }, [isOpen]);

  useEffect(() => {
    sessionStorage.setItem(
      SESSION_STORAGE_MESSAGES_KEY,
      JSON.stringify(messages)
    );
  }, [messages]);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  }, [messages, isSending, isOpen]);

  const quickPrompts = useMemo(
    () => [
      "Summarize candidate strengths and gaps.",
      "What skills are missing for this role?",
      "Suggest technical interview questions.",
      "What needs human verification?",
    ],
    []
  );

  const getActiveAnalysisId = (): string | undefined => {
    const latestRaw = localStorage.getItem("latestResult");
    if (!latestRaw) return undefined;
    try {
      const parsed = JSON.parse(latestRaw) as { _id?: unknown };
      return typeof parsed._id === "string" ? parsed._id : undefined;
    } catch {
      return undefined;
    }
  };

  const handleClear = () => {
    setMessages([starterMessage]);
    sessionStorage.setItem(
      SESSION_STORAGE_MESSAGES_KEY,
      JSON.stringify([starterMessage])
    );
  };

  const sendMessage = async (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message || isSending) return;

    const userMessage: ChatMessage = { role: "user", content: message };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const data = await apiFetch<ChatApiResponse>("/chat", {
        method: "POST",
        body: JSON.stringify({
          message,
          history: nextMessages.slice(-6),
          analysisId: getActiveAnalysisId(),
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.error || data.reply || "No response generated.",
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err instanceof ApiError
              ? err.message
              : "Unable to connect to recruiter assistant backend.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  if (!mounted || shouldHideChatbot) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {isOpen && (
        <div
          role="dialog"
          aria-label="Recruiter Assistant"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[385px] overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#0F2C21] via-[#143D2D] to-[#17523B] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1C6B4A]">
                <Sparkles className="h-4 w-4 text-[#6EE7B7]" />
              </div>
              <div className="min-w-0">
                <h3 className="hero-title text-xl font-medium leading-none">
                  ResiLens Assistant
                </h3>
                {activeFileName ? (
                  <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-[#6EE7B7]">
                    <FileText className="h-3 w-3 shrink-0" />
                    <span className="truncate">{activeFileName}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#A8B5AE]">
                    Recruiter screening guidance
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A8B5AE] hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A8B5AE] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={containerRef}
            className="max-h-[380px] space-y-3 overflow-y-auto bg-[var(--bg-app)] p-4"
          >
            {messages.map((msg, idx) => (
              <div
                key={`${msg.role}-${idx}`}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed overflow-hidden ${
                    msg.role === "user"
                      ? "rounded-br-sm bg-[#1C6B4A] text-white"
                      : "rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  }`}
                >
                  <MarkdownContent
                    content={msg.content}
                    variant="chat"
                    inverse={msg.role === "user"}
                  />
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-contrast)]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input & Quick Prompts */}
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  disabled={isSending}
                  className="whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[#1C6B4A] hover:text-[var(--brand-contrast)] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder="Ask about candidate fit or interview questions..."
                className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
              />
              <button
                type="button"
                onClick={() => void sendMessage(input)}
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1C6B4A] text-white hover:bg-[#14563A] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close recruiter assistant" : "Open recruiter assistant"}
        className="ml-auto flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-r from-[#176B47] to-[#238A5E] text-white shadow-lg transition-transform hover:scale-105 hover:from-[#14563A] hover:to-[#1C6B4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A] focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageSquare className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}
