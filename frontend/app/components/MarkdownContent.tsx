"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownContentProps = {
  content: string;
  variant?: "chat" | "report";
  inverse?: boolean;
};

function sanitizeHref(href?: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  ) {
    return trimmed;
  }
  return undefined;
}

export default function MarkdownContent({
  content,
  variant = "report",
  inverse = false,
}: MarkdownContentProps) {
  const isChat = variant === "chat";
  const textCls = inverse
    ? "text-white"
    : isChat
    ? "text-[var(--text-primary)]"
    : "text-[var(--text-secondary)]";
  const strongCls = inverse ? "font-semibold text-white" : "font-semibold text-[var(--text-primary)]";
  const borderCls = inverse ? "border-white/25" : "border-[var(--border-subtle)]";
  const thBgCls = inverse ? "bg-white/15 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-primary)]";
  const codeBgCls = inverse ? "bg-black/25 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-primary)]";

  return (
    <div className={`min-w-0 break-words ${isChat ? "text-xs leading-relaxed" : "text-sm leading-relaxed"} ${textCls}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className={`hero-title ${isChat ? "text-base" : "text-2xl"} font-medium mt-3 mb-1.5 ${strongCls}`}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className={`hero-title ${isChat ? "text-[15px]" : "text-xl"} font-medium mt-3 mb-1.5 ${strongCls}`}>
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className={`hero-title ${isChat ? "text-sm" : "text-lg"} font-medium mt-2.5 mb-1 ${strongCls}`}>
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className={`font-semibold ${isChat ? "text-xs" : "text-sm"} mt-2 mb-1 ${strongCls}`}>
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => <strong className={strongCls}>{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => (
            <ul className="mb-2 ml-4 list-disc space-y-1 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2 ml-4 list-decimal space-y-1 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          hr: () => <hr className={`my-2.5 border-t ${borderCls}`} />,
          blockquote: ({ children }) => (
            <blockquote className={`my-2 border-l-2 pl-3 italic ${borderCls}`}>
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => {
            const safe = sanitizeHref(href);
            if (!safe) return <span>{children}</span>;
            return (
              <a
                href={safe}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  inverse
                    ? "underline underline-offset-2 text-emerald-100 hover:text-white"
                    : "underline underline-offset-2 text-[var(--brand-contrast)] hover:opacity-80"
                }
              >
                {children}
              </a>
            );
          },
          code: ({ className, children }) => {
            const isBlock = Boolean(className && className.includes("language-"));
            if (isBlock) {
              return (
                <code className="block mono-font text-[11px] leading-relaxed">
                  {children}
                </code>
              );
            }
            return (
              <code className={`mono-font rounded px-1.5 py-0.5 text-[11px] ${codeBgCls}`}>
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className={`my-2 overflow-x-auto rounded-xl border ${borderCls} ${codeBgCls} p-3`}>
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className={`my-2.5 w-full overflow-x-auto rounded-xl border ${borderCls}`}>
              <table className="w-full min-w-[260px] border-collapse text-left text-[11px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => <thead className={thBgCls}>{children}</thead>,
          tbody: ({ children }) => <tbody>{children}</tbody>,
          tr: ({ children }) => (
            <tr className={`border-b last:border-b-0 ${borderCls}`}>{children}</tr>
          ),
          th: ({ children }) => (
            <th className={`px-2.5 py-1.5 font-semibold whitespace-nowrap border-r last:border-r-0 ${borderCls}`}>
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className={`px-2.5 py-1.5 align-top border-r last:border-r-0 ${borderCls}`}>
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
