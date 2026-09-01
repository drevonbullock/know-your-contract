"use client";

import type { MetaEvent } from "@/lib/types";
import AgentCard from "@/components/AgentCard";
import EscalationBanner from "@/components/EscalationBanner";
import SourceBlock from "@/components/SourceBlock";
import FeedbackButtons from "@/components/FeedbackButtons";
import StatusPill, { type StatusKind } from "@/components/StatusPill";

export type Phase = "searching" | "streaming" | "done" | "error";
export type Status = { kind: StatusKind; label?: string };

export type Exchange = {
  question: string;
  answer: string;
  meta: MetaEvent | null;
  statuses: Status[];
  error?: string;
  hadImage?: boolean;
};

// belt-and-suspenders: the prompt forbids markdown, but strip stray markers
// so they never render literally
function stripMd(text: string): string {
  return text.replace(/\*\*/g, "").replace(/^#{1,4}\s+/gm, "");
}

function isRefusal(meta: MetaEvent | null, answer: string): boolean {
  if (meta?.refusal) return true;
  return answer
    .replace(/[’]/g, "'")
    .trimStart()
    .startsWith("I couldn't find that in the contract");
}

function ExchangeView({
  exchange,
  live,
  phase,
  onReset,
  suppressBanner,
}: {
  exchange: Exchange;
  live: boolean; // last exchange in the thread
  phase: Phase;
  onReset: () => void;
  suppressBanner?: boolean;
}) {
  const refused = isRefusal(exchange.meta, exchange.answer);
  const busy = live && (phase === "searching" || phase === "streaming");
  const failed = live && phase === "error";
  const settled = !live || phase === "done" || phase === "error";
  const showBanner = exchange.meta?.banner && !failed && !suppressBanner;

  return (
    <div className="space-y-4">
      <div
        dir="auto"
        className="rise ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md border border-bubble-line bg-bubble px-4 py-3 text-[15px] font-medium leading-snug"
      >
        {exchange.hadImage && (
          <span className="mb-1.5 flex w-fit items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted">
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 7h3l2-2.5h6L17 7h3a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V8.5A1.5 1.5 0 0 1 4 7z" />
              <circle cx="12" cy="13.5" r="3.5" />
            </svg>
            Photo attached
          </span>
        )}
        {exchange.question}
      </div>

      <AgentCard className="rise rise-1">
        {exchange.statuses.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {exchange.statuses.map((s, i) => (
              <StatusPill
                key={`${s.kind}-${i}`}
                kind={s.kind}
                label={s.label}
                live={busy && i === exchange.statuses.length - 1}
              />
            ))}
          </div>
        )}

        {showBanner && <EscalationBanner />}

        {live && phase === "searching" && (
          <div className="space-y-1 py-1">
            <p className="animate-pulse text-sm font-medium text-muted">
              Searching the contract…
            </p>
            <p className="text-xs text-muted/70">
              Slow connection? Hang tight, this can take a few seconds.
            </p>
          </div>
        )}

        {failed && (
          <p className="text-[15px] leading-relaxed">{exchange.error}</p>
        )}

        {exchange.answer && !failed && (
          <p
            dir="auto"
            className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/95"
          >
            {stripMd(exchange.answer)}
            {busy && phase === "streaming" && (
              <span className="caret" aria-hidden />
            )}
          </p>
        )}

        {refused && settled && !failed && (
          <div className="mt-4 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
            <p className="mb-1 font-semibold text-foreground/80">
              Why answers come back empty
            </p>
            <p>
              This tool only knows what is printed in the contract booklet. It
              cannot see personal records like your current balances,
              schedules, or pay stubs. It also does not cover each
              hospital&apos;s own internal policies, health plan details from
              the benefit fund, or laws outside the contract. Your delegate or
              HR can help with those.
            </p>
          </div>
        )}

        {!refused &&
          settled &&
          !failed &&
          exchange.meta &&
          exchange.meta.sources.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                What the contract says, word for word
              </p>
              {exchange.meta.sources.map((s, i) => (
                <SourceBlock key={i} source={s} />
              ))}
            </div>
          )}

        {settled && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
            {!failed && exchange.meta?.queryId != null ? (
              <FeedbackButtons queryId={exchange.meta.queryId} />
            ) : (
              <span />
            )}
            {live && (
              <button
                type="button"
                onClick={onReset}
                className="text-xs font-semibold text-badge-fg transition hover:text-accent-strong"
              >
                ← All questions
              </button>
            )}
          </div>
        )}
      </AgentCard>
    </div>
  );
}

export default function AnswerView({
  thread,
  phase,
  onReset,
  caseMode = false,
}: {
  thread: Exchange[];
  phase: Phase;
  onReset: () => void;
  caseMode?: boolean;
}) {
  return (
    <div className="space-y-6">
      {caseMode && <EscalationBanner />}
      {thread.map((exchange, i) => (
        <ExchangeView
          key={i}
          exchange={exchange}
          live={i === thread.length - 1}
          phase={phase}
          onReset={onReset}
          suppressBanner={caseMode}
        />
      ))}
    </div>
  );
}
