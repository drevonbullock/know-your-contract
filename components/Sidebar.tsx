"use client";

import Link from "next/link";
import {
  MarkIcon,
  PlusIcon,
  ChatIcon,
  TrashIcon,
  InfoIcon,
  ShieldIcon,
  BriefcaseIcon,
  FileTextIcon,
} from "@/components/icons";
import type { HistoryItem } from "@/lib/history";
import { relativeTime } from "@/lib/history";

export default function Sidebar({
  history,
  activeId,
  onNew,
  onSelect,
  onClear,
  onClose,
}: {
  history: HistoryItem[];
  activeId: string | null;
  onNew: () => void;
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 px-4 pb-4 pt-5">
        <button
          type="button"
          onClick={onNew}
          aria-label="Back to the home screen"
          className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition hover:opacity-80 active:scale-[0.98]"
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-badge-fg">
            <MarkIcon className="h-4 w-4" />
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500"
            />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
            Know Your Contract
          </span>
        </button>
        {onClose && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="ml-auto rounded-full p-1.5 text-muted transition hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>

      <div className="px-4">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 btn-primary rounded-full py-3 text-sm font-semibold text-white transition active:scale-[0.99]"
        >
          <PlusIcon className="h-4 w-4" />
          New question
        </button>
      </div>

      <div className="mt-6 flex items-center justify-between px-5">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          Your questions
        </span>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-foreground"
          >
            <TrashIcon className="h-3 w-3" />
            Clear all
          </button>
        )}
      </div>

      <div className="mt-2 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {history.length === 0 ? (
          <p className="px-2 pt-2 text-[13px] leading-relaxed text-muted">
            Questions you ask will show up here, so you can come back to any
            answer later.
          </p>
        ) : (
          history.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => onSelect(h)}
              className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] leading-snug transition ${
                activeId === h.id
                  ? "bg-surface-2 text-foreground"
                  : "text-foreground/80 hover:bg-surface-2/60"
              }`}
            >
              {h.mode === "case" ? (
                <BriefcaseIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-banner-fg" />
              ) : (
                <ChatIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              )}
              <span className="min-w-0">
                <span className="line-clamp-2">{h.question}</span>
                <span className="mt-0.5 block text-[11px] text-muted">
                  {relativeTime(h.ts)}
                </span>
              </span>
            </button>
          ))
        )}
      </div>

      <div className="space-y-0.5 border-t border-line px-3 py-3">
        <Link
          href="/about"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground/80 transition hover:bg-surface-2/60 hover:text-foreground"
        >
          <InfoIcon className="h-4 w-4 text-muted" />
          About this tool
        </Link>
        <Link
          href="/about#disclaimer"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground/80 transition hover:bg-surface-2/60 hover:text-foreground"
        >
          <ShieldIcon className="h-4 w-4 text-muted" />
          Disclaimer
        </Link>
        <a
          href="https://kfwykfwhykltcdmkjeef.supabase.co/storage/v1/object/public/docs/contract-2021-2024.pdf"
          target="_blank"
          rel="noopener"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground/80 transition hover:bg-surface-2/60 hover:text-foreground"
        >
          <FileTextIcon className="h-4 w-4 text-muted" />
          Read the full contract (PDF)
        </a>
        <p className="px-3 pt-1.5 text-[11px] text-muted">
          Contract loaded: Oct 2021 to Sep 2024
        </p>
      </div>
    </div>
  );
}
