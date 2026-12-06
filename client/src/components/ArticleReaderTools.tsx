"use client";

import { useEffect, useRef, useState } from "react";
import type { ArticleTocItem } from "@/lib/article-utils";

/**
 * Thin warm-gradient scroll progress indicator anchored directly beneath the 72px header.
 * Uses GPU-composited scaleX transform directly on the DOM node (zero React re-renders during scroll).
 */
export function ReadingProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-[72px] inset-x-0 z-40 h-[3px] bg-outline-variant/30 pointer-events-none print:hidden"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-primary via-accent to-secondary will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

type FontScale = "sm" | "md" | "lg";
type FontMode = "serif" | "sans";

interface ArticleBodyReaderProps {
  html: string;
  contentClassName: "blog-content" | "lesson-content";
  excerpt?: string;
}

const FONT_SIZE_CLASS: Record<FontScale, string> = {
  sm: "article-scale-sm",
  md: "article-scale-md",
  lg: "article-scale-lg"
};

/**
 * Interactive reading surface wrapping sanitized article HTML with:
 * - Font size comfort controls (A- / A / A+)
 * - Typography switch (Serif văn chương vs Sans hiện đại)
 * - Copy link & Print / Save PDF utilities
 */
export function ArticleBodyReader({
  html,
  contentClassName,
  excerpt
}: ArticleBodyReaderProps) {
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [fontMode, setFontMode] = useState<FontMode>("serif");
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  return (
    <div>
      {/* Reading Comfort Toolbar */}
      <div className="bg-surface-container-low/75 border-b border-outline-variant/60 px-5 sm:px-10 md:px-12 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-on-surface-variant hidden sm:inline">
            Tùy chỉnh đọc
          </span>

          {/* Font Size Segmented Pill */}
          <div
            className="inline-flex items-center bg-white rounded-full p-0.5 border border-outline-variant/80 shadow-sm"
            role="group"
            aria-label="Cỡ chữ bài viết"
          >
            {(
              [
                { id: "sm", label: "A-", title: "Cỡ chữ nhỏ" },
                { id: "md", label: "A", title: "Cỡ chữ vừa" },
                { id: "lg", label: "A+", title: "Cỡ chữ lớn" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.title}
                onClick={() => setFontScale(opt.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                  fontScale === opt.id
                    ? "bg-primary text-white shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Font Family Switcher */}
          <div
            className="inline-flex items-center bg-white rounded-full p-0.5 border border-outline-variant/80"
            role="group"
            aria-label="Kiểu chữ bài viết"
          >
            <button
              type="button"
              onClick={() => setFontMode("serif")}
              className={`px-3 py-1 rounded-full text-xs font-serif font-bold transition-all ${
                fontMode === "serif"
                  ? "bg-secondary text-white shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Văn chương
            </button>
            <button
              type="button"
              onClick={() => setFontMode("sans")}
              className={`px-3 py-1 rounded-full text-xs font-body font-bold transition-all ${
                fontMode === "sans"
                  ? "bg-secondary text-white shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Hiện đại
            </button>
          </div>
        </div>

        {/* Share & Print Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-bold border transition-all ${
              copied
                ? "bg-secondary-fixed border-secondary/30 text-secondary"
                : "bg-white border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {copied ? "check" : "link"}
            </span>
            <span>{copied ? "Đã chép link" : "Chia sẻ"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="In hoặc lưu PDF bài viết"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-bold bg-white border border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-primary transition-all"
          >
            <span className="material-symbols-outlined text-[15px]">print</span>
            <span className="hidden sm:inline">In bài</span>
          </button>
        </div>
      </div>

      {/* Main Reading Paper Area */}
      <div className="px-6 sm:px-10 md:px-14 py-8 sm:py-11">
        <div className="max-w-[68ch] mx-auto">
          {excerpt && (
            <div className="relative mb-9 rounded-2xl bg-gradient-to-br from-surface-container-low via-[#FAF5EC] to-white border border-outline-variant/75 p-5 sm:p-6">
              <span
                aria-hidden="true"
                className="absolute -top-3 left-5 px-2.5 py-0.5 rounded-full bg-secondary text-white text-[10px] font-extrabold uppercase tracking-[0.16em]"
              >
                Tóm lược
              </span>
              <p className="font-serif italic text-[17px] sm:text-[18.5px] leading-[1.8] text-on-surface/90 pt-1">
                {excerpt}
              </p>
            </div>
          )}

          <div
            className={`article-prose ${contentClassName} ${FONT_SIZE_CLASS[fontScale]} ${
              fontMode === "serif" ? "article-font-serif" : "article-font-sans"
            }`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Sticky sidebar Table of Contents with active-heading tracking.
 */
export function TableOfContentsCard({
  items,
  title = "Mục lục bài viết"
}: {
  items: ArticleTocItem[];
  title?: string;
}) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "");

  useEffect(() => {
    if (items.length < 2) return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-90px 0px -65% 0px",
        threshold: 0
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav
      aria-label={title}
      className="bg-white rounded-2xl p-6 border border-outline-variant/80 shadow-editorial print:hidden"
    >
      <div className="flex items-center gap-2 pb-3 mb-4 border-b border-outline-variant/60">
        <span className="material-symbols-outlined text-primary text-[20px]">toc</span>
        <h3 className="font-serif text-lg font-bold text-on-surface">{title}</h3>
      </div>

      <ul className="space-y-1">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => {
                  const target = document.getElementById(item.id);
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    setActiveId(item.id);
                  }
                }}
                className={`block py-1.5 pr-3 rounded-r-lg border-l-2 text-[13px] leading-snug transition-all ${
                  item.level === 3 ? "pl-6" : "pl-3.5"
                } ${
                  isActive
                    ? "border-primary bg-primary-fixed/45 text-primary-dark font-bold"
                    : "border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline hover:bg-surface-container-low/70 font-medium"
                }`}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Compact copy-link button for article footers/headers.
 */
export function ShareArticleButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
        copied
          ? "bg-secondary-fixed border-secondary/30 text-secondary"
          : "bg-white border-outline-variant text-on-surface hover:border-primary/40 hover:text-primary"
      }`}
    >
      <span className="material-symbols-outlined text-[16px]">
        {copied ? "check_circle" : "share"}
      </span>
      <span>{copied ? "Đã sao chép liên kết!" : "Chia sẻ bài viết"}</span>
    </button>
  );
}
