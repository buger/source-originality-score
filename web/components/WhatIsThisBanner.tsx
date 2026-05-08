"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const STORAGE_KEY = "sos.welcome.dismissed.v1";

/**
 * First-visit explainer rendered above the leaderboard.
 *
 * - Dismissible; persisted in localStorage so returning visitors don't see it.
 * - Subtle entry animation: fade + slight rise.
 * - Renders nothing on first paint (avoids SSR/CSR flash) and shows after mount
 *   if not previously dismissed.
 */
export default function WhatIsThisBanner() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    const id = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const handleClose = () => {
    setClosing(true);
    window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        /* ignore */
      }
      setOpen(false);
      setClosing(false);
    }, 200);
  };

  if (!open && !closing) return null;

  return (
    <div
      role="region"
      aria-label="What is this?"
      className={[
        "relative rounded-lg border border-accent/30 bg-gradient-to-br from-accent/10 via-bg-elevated to-bg-elevated",
        "p-4 sm:p-5 transition-all duration-300 ease-out",
        closing || !entered
          ? "opacity-0 -translate-y-2"
          : "opacity-100 translate-y-0",
      ].join(" ")}
    >
      <button
        onClick={handleClose}
        aria-label="Dismiss"
        className="absolute right-2 top-2 p-1.5 text-ink-subtle hover:text-ink rounded transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M3 3l8 8M11 3l-8 8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <div className="flex items-start gap-3">
        <div
          aria-hidden
          className="hidden sm:flex shrink-0 h-9 w-9 rounded-full bg-accent/20 border border-accent/40 items-center justify-center text-accent-gold text-lg leading-none"
        >
          ★
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink mb-1.5">
            What is this?
          </div>
          <p className="text-[13.5px] leading-relaxed text-ink-muted max-w-2xl">
            When multiple daily.dev sources cover the same story, somebody got
            there first. This leaderboard ranks sources by how often they{" "}
            <span className="text-ink">scoop</span> versus{" "}
            <span className="text-ink">echo</span>. Stories are matched by
            canonical URL or fuzzy title similarity; the score is
            Bayesian-shrunk so a single lucky scoop doesn&apos;t crown an
            unknown blog.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
            <Link
              href="/about"
              className="text-accent hover:text-accent-alt transition-colors duration-150"
            >
              How the score works →
            </Link>
            <a
              href="https://buger.github.io/source-bias-atlas/"
              className="text-ink-muted hover:text-ink transition-colors duration-150"
            >
              Try the sibling Bias Atlas →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
