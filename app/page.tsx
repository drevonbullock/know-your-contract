"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QuestionChips from "@/components/QuestionChips";
import AgentCard from "@/components/AgentCard";
import EscalationBanner from "@/components/EscalationBanner";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import AnswerView, {
  type Exchange,
  type Phase,
  type Status,
} from "@/components/AnswerView";
import { askStream, AskError } from "@/lib/sse-client";
import {
  type HistoryItem,
  loadHistory,
  upsertHistoryItem,
  clearHistory,
} from "@/lib/history";
import {
  InfoIcon,
  MarkIcon,
  HistoryIcon,
  BriefcaseIcon,
  CameraIcon,
  ArrowLeftIcon,
} from "@/components/icons";
import type { MetaEvent, Turn } from "@/lib/types";

const RATE_LIMIT_MSG =
  "You've reached today's limit of 20 questions. Ask your delegate, or come back tomorrow.";
const GENERIC_ERROR_MSG =
  "Something went wrong on our end. Give it a minute and try again.";
const REFUSAL_TEXT =
  "I couldn't find that in the contract. Ask your delegate.";
const INTRO_KEY = "kyc_intro_dismissed";

export default function Home() {
  const [phase, setPhase] = useState<Phase | "idle">("idle");
  const [thread, setThread] = useState<Exchange[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"ask" | "case">("ask");
  const [caseImage, setCaseImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [introDismissed, setIntroDismissed] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const busyRef = useRef(false);
  const wroteRef = useRef(false);
  const refusedRef = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const threadIdRef = useRef<string | null>(null);
  const threadRef = useRef<Exchange[]>([]);
  const busy = phase === "searching" || phase === "streaming";
  const inThread = thread.length > 0;
  const inSubView = inThread || mode === "case";

  useEffect(() => {
    try {
      setIntroDismissed(!!localStorage.getItem(INTRO_KEY));
    } catch {
      // storage blocked; keep the intro hidden rather than crash
    }
    setHistory(loadHistory());
  }, []);

  // the phone's own back gesture should return to the home screen, not
  // leave the site: entering a thread pushes one history entry, and popping
  // it resets the view (reset uses only stable setters and refs)
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const onPop = () => {
      if (threadRef.current.length > 0 || modeRef.current === "case") reset();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function markThreadEntered(wasEmpty: boolean) {
    if (wasEmpty) {
      try {
        window.history.pushState({ kycThread: true }, "");
      } catch {
        // history API blocked; the visible back arrow still works
      }
    }
  }

  function dismissIntro() {
    setIntroDismissed(true);
    try {
      localStorage.setItem(INTRO_KEY, "1");
    } catch {
      // fine; it just shows again next visit
    }
  }

  function updateLast(patch: Partial<Exchange>) {
    setThread((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev.slice(0, -1), { ...prev[prev.length - 1], ...patch }];
      threadRef.current = next;
      return next;
    });
  }

  function pushStatus(s: Status) {
    setThread((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const next = [
        ...prev.slice(0, -1),
        { ...last, statuses: [...last.statuses, s] },
      ];
      threadRef.current = next;
      return next;
    });
  }

  function clearHold() {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function scrollToEnd() {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    });
  }

  // while the answer streams, keep the newest text on screen, but only when
  // the reader is already near the bottom so scrolling up to reread is never
  // fought
  function followStream() {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) {
      requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight }));
    }
  }

  async function ask(
    q: string,
    askOpts?: { isRetry?: boolean; image?: string | null }
  ) {
    if (busyRef.current) return;
    busyRef.current = true;
    wroteRef.current = false;
    refusedRef.current = false;

    // conversation history for the model: all prior completed exchanges
    const historyTurns: Turn[] = threadRef.current.flatMap((ex) =>
      ex.answer
        ? [
            { role: "user" as const, content: ex.question },
            { role: "assistant" as const, content: ex.answer },
          ]
        : []
    );

    if (!threadIdRef.current) threadIdRef.current = crypto.randomUUID();
    markThreadEntered(
      !askOpts?.isRetry && threadRef.current.length === 0 && mode !== "case"
    );
    const imageToSend =
      askOpts?.image !== undefined
        ? askOpts.image
        : mode === "case"
          ? caseImage
          : null;
    setCaseImage(null);
    setImageError("");
    const newExchange: Exchange = {
      question: q,
      answer: "",
      meta: null,
      statuses: [{ kind: "searching" }],
      hadImage: !!imageToSend,
      image: imageToSend ?? undefined,
    };
    setThread((prev) => {
      const next = [...prev, newExchange];
      threadRef.current = next;
      return next;
    });
    setPhase("searching");
    setDrawerOpen(false);
    scrollToEnd();

    holdTimer.current = setTimeout(() => {
      pushStatus({ kind: "hold", label: "Hold on, still looking" });
    }, 4500);

    let acc = "";
    let metaLocal: MetaEvent | null = null;

    try {
      const opts =
        mode === "case"
          ? { mode: "case" as const, image: imageToSend }
          : undefined;
      await askStream(q, historyTurns, {
        meta: (data) => {
          clearHold();
          const m = data as MetaEvent;
          metaLocal = m;
          updateLast({ meta: m });
          if (m.refusal) {
            refusedRef.current = true;
            acc = REFUSAL_TEXT;
            pushStatus({ kind: "refused" });
            updateLast({ answer: REFUSAL_TEXT });
            setPhase("done");
          } else {
            const n = m.sources.length;
            pushStatus({
              kind: "review",
              label: `In review: ${n} section${n === 1 ? "" : "s"}`,
            });
          }
        },
        delta: (data) => {
          const { text } = data as { text: string };
          if (!wroteRef.current) {
            wroteRef.current = true;
            pushStatus({ kind: "writing" });
          }
          acc += text;
          updateLast({ answer: acc });
          setPhase("streaming");
          followStream();
        },
        done: () => {
          if (!refusedRef.current) pushStatus({ kind: "done" });
          setPhase("done");
          const id = threadIdRef.current!;
          const item: HistoryItem = {
            id,
            question: threadRef.current[0]?.question ?? q,
            thread: threadRef.current.map((ex) => ({
              question: ex.question,
              answer: ex.question === q ? acc : ex.answer,
              meta: ex.question === q ? metaLocal : ex.meta,
            })),
            ts: Date.now(),
            ...(mode === "case" ? { mode: "case" as const } : {}),
          };
          setHistory(upsertHistoryItem(item));
          setActiveId(id);
        },
        error: (data) => {
          clearHold();
          pushStatus({ kind: "blocked" });
          updateLast({
            error:
              (data as { message?: string }).message ?? GENERIC_ERROR_MSG,
          });
          setPhase("error");
        },
      }, opts);
      // stream ended without a done/error event (dropped connection)
      setPhase((p) => (p === "searching" || p === "streaming" ? "done" : p));
    } catch (e) {
      clearHold();
      const limited = e instanceof AskError && e.status === 429;
      pushStatus({
        kind: "blocked",
        label: limited ? "Daily limit reached" : "Blocked",
      });
      updateLast({ error: limited ? RATE_LIMIT_MSG : GENERIC_ERROR_MSG });
      setPhase("error");
    } finally {
      clearHold();
      busyRef.current = false;
    }
  }

  // re-ask the question that just failed, keeping any attached photo, without
  // pushing a second back-gesture history entry
  function retryLast() {
    if (busyRef.current) return;
    const last = threadRef.current[threadRef.current.length - 1];
    if (!last) return;
    const next = threadRef.current.slice(0, -1);
    threadRef.current = next;
    setThread(next);
    void ask(last.question, { isRetry: true, image: last.image ?? null });
  }

  function reset() {
    setPhase("idle");
    setThread([]);
    threadRef.current = [];
    threadIdRef.current = null;
    setActiveId(null);
    setDrawerOpen(false);
    setMode("ask");
    setCaseImage(null);
    setImageError("");
  }

  function restore(item: HistoryItem) {
    if (busyRef.current) return;
    markThreadEntered(threadRef.current.length === 0);
    const exchanges: Exchange[] = item.thread.map((ex) => ({
      question: ex.question,
      answer: ex.answer,
      meta: ex.meta,
      statuses: [],
    }));
    setThread(exchanges);
    threadRef.current = exchanges;
    threadIdRef.current = item.id;
    setPhase("done");
    setActiveId(item.id);
    setDrawerOpen(false);
    setMode(item.mode === "case" ? "case" : "ask");
    setCaseImage(null);
    setImageError("");
    scrollToEnd();
  }

  function handleClear() {
    clearHistory();
    setHistory([]);
    if (activeId) reset();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (q.length >= 2 && !busy) {
      setInput("");
      ask(q);
    }
  }

  const fileRef = useRef<HTMLInputElement | null>(null);

  function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setImageError("That file isn't a photo. Take a picture of the paper instead.");
      return;
    }
    if (f.size > 4_000_000) {
      setImageError("That photo is too big. Try one under 4MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCaseImage(reader.result as string);
      setImageError("");
    };
    reader.readAsDataURL(f);
  }

  const sidebarProps = {
    history,
    activeId,
    onNew: reset,
    onSelect: restore,
    onClear: handleClear,
  };
  const sidebar = <Sidebar {...sidebarProps} />;
  const sidebarMobile = (
    <Sidebar {...sidebarProps} onClose={() => setDrawerOpen(false)} />
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* desktop sidebar */}
      <aside className="hidden w-[290px] shrink-0 border-r border-line bg-surface/60 backdrop-blur-sm md:block">
        {sidebar}
      </aside>

      {/* mobile drawer: always mounted, toggled with transforms, so opening
          is instant on phones instead of paying a mount+paint cost */}
      <div
        className={`fixed inset-0 z-40 md:hidden ${
          drawerOpen ? "" : "pointer-events-none"
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity duration-200 ${
            drawerOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-[300px] border-r border-line bg-surface transition-transform duration-200 ease-out ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {sidebarMobile}
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* mobile top bar */}
        <header className="flex items-center justify-between px-4 pb-1 pt-4 md:hidden">
          {inSubView ? (
            <button
              type="button"
              aria-label="Back to all questions"
              onClick={reset}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-foreground/90 transition hover:text-white"
            >
              <ArrowLeftIcon className="h-4.5 w-4.5" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Open your questions"
              onClick={() => setDrawerOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:text-white"
            >
              <HistoryIcon className="h-4.5 w-4.5" />
            </button>
          )}
          <button
            type="button"
            onClick={reset}
            aria-label="Back to the home screen"
            className="flex items-center gap-2 active:scale-[0.98]"
          >
            <span className="relative grid h-8 w-8 place-items-center rounded-full border border-line bg-surface text-badge-fg">
              <MarkIcon className="h-3.5 w-3.5" />
              <span
                aria-hidden
                className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-background bg-emerald-400"
              />
            </span>
            <span className="font-display text-[15px] font-semibold text-white">
              Know Your Contract
            </span>
          </button>
          {inSubView ? (
            <button
              type="button"
              aria-label="Open your questions"
              onClick={() => setDrawerOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:text-white"
            >
              <HistoryIcon className="h-4.5 w-4.5" />
            </button>
          ) : (
            <Link
              href="/about"
              aria-label="About this tool"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:text-white"
            >
              <InfoIcon className="h-4.5 w-4.5" />
            </Link>
          )}
        </header>

        {/* scrollable content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[860px] px-5 pb-8 pt-4 sm:px-8 md:pt-12">
            {!inThread && mode === "case" ? (
              <div>
                <h1 className="rise mx-auto max-w-[700px] text-center font-display text-[38px] font-bold leading-[1.05] tracking-tight text-white sm:text-5xl">
                  Case prep
                </h1>
                <p className="rise rise-1 mx-auto mt-4 max-w-[560px] text-center text-[16px] font-medium leading-snug text-white">
                  Tell it what happened. It finds every contract rule that
                  touches your case, deadlines first, so you can bring it all
                  to your delegate.
                </p>
                <div className="rise rise-2 mx-auto mt-7 max-w-[640px]">
                  <EscalationBanner />
                  <AgentCard>
                    <div className="space-y-3 text-[15px] leading-relaxed text-foreground/90">
                      <p>
                        Start with what happened, in your own words. Helpful
                        details: what they say you did, what discipline you got
                        or expect (a write-up, a suspension, a discharge, that
                        word means being fired), the dates, and your job. If
                        the write-up is on paper, tap the camera below and add
                        a photo of it.
                      </p>
                      <p className="text-[13px] text-muted">
                        Private by design: what you share here is never stored
                        on our servers and never written to the question log.
                        It stays on this device only.
                      </p>
                    </div>
                  </AgentCard>
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-4 text-xs font-semibold text-badge-fg transition hover:text-accent-strong"
                  >
                    ← Back to regular questions
                  </button>
                </div>
              </div>
            ) : !inThread ? (
              <div>
                <h1 className="rise mx-auto max-w-[700px] text-center font-display text-[44px] font-bold leading-[1.03] tracking-tight text-white sm:text-6xl">
                  Know Your Contract
                </h1>
                <p className="rise rise-1 mx-auto mt-4 max-w-[560px] text-center text-[17px] font-medium leading-snug text-white sm:text-lg">
                  This AI helps you find what your contract says. Your delegate
                  helps you act on it.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMode("case");
                    markThreadEntered(true);
                  }}
                  className="rise rise-2 mx-auto mt-7 flex w-full max-w-[640px] items-center gap-3 rounded-2xl border border-danger-line bg-danger-bg px-5 py-4 text-left transition hover:brightness-125 active:scale-[0.99]"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger-fg/15 text-danger-fg">
                    <BriefcaseIcon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-danger-fg">
                      Got a write-up or facing discipline?
                    </span>
                    <span className="block text-[13px] leading-snug text-danger-fg/80">
                      Start case prep: tell it what happened, add a photo of
                      the paper, and see every contract rule that touches your
                      case.
                    </span>
                  </span>
                </button>
                {!introDismissed && (
                  <AgentCard
                    className="rise rise-2 mx-auto mt-8 max-w-[640px]"
                    onDismiss={dismissIntro}
                  >
                    <p className="text-[15px] leading-relaxed text-foreground/90">
                      Tap a question below, or ask in your own words: pay,
                      schedules, time off, discipline. You&apos;ll see the
                      contract&apos;s own wording every time, and you can ask
                      follow-up questions too.
                    </p>
                  </AgentCard>
                )}
                <p className="rise rise-3 mb-3 mt-9 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Common questions
                </p>
                <div className="rise rise-4 mx-auto max-w-[780px]">
                  <QuestionChips onAsk={ask} disabled={busy} />
                </div>
              </div>
            ) : (
              <div className="pt-1">
                <AnswerView
                  thread={thread}
                  phase={phase === "idle" ? "done" : phase}
                  onReset={reset}
                  onRetry={
                    thread[thread.length - 1]?.error === RATE_LIMIT_MSG
                      ? undefined
                      : retryLast
                  }
                  caseMode={mode === "case"}
                />
              </div>
            )}
          </div>
          <Footer />
        </div>

        {/* pinned input; footer lives at the end of the scroll area */}
        <div className="shrink-0">
          <div className="mx-auto w-full max-w-[760px] px-5 pb-4 sm:px-8">
            <form
              onSubmit={submit}
              className="rounded-[26px] border border-line bg-surface p-3 shadow-[0_18px_44px_-18px_rgba(0,0,0,0.8)]"
            >
              {mode === "case" && caseImage && (
                <div className="mb-2 flex items-center gap-2.5 px-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={caseImage}
                    alt="Attached document"
                    className="h-12 w-12 rounded-lg border border-line object-cover"
                  />
                  <span className="text-xs text-muted">
                    Photo ready to send
                  </span>
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setCaseImage(null)}
                    className="ml-auto rounded-full p-1.5 text-muted transition hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="m6 6 12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              )}
              {imageError && (
                <p className="mb-2 px-2 text-xs font-medium text-banner-fg">
                  {imageError}
                </p>
              )}
              <input
                type="text"
                dir="auto"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === "case"
                    ? inThread
                      ? "Reply or add more details…"
                      : "What happened? Start in your own words…"
                    : inThread
                      ? "Ask a follow-up…"
                      : "Ask about pay, schedules, time off, discipline…"
                }
                maxLength={mode === "case" ? 1000 : 300}
                enterKeyHint="send"
                className="w-full bg-transparent px-2 pb-3 pt-1 text-[16px] outline-none placeholder:text-muted/70"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link
                    href="/about"
                    aria-label="About this tool"
                    className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:text-white"
                  >
                    <InfoIcon className="h-4 w-4" />
                  </Link>
                  {mode === "case" && (
                    <>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        aria-label="Add a photo of your write-up"
                        className="grid h-10 w-10 place-items-center rounded-full border border-banner-line text-banner-fg transition hover:brightness-125"
                      >
                        <CameraIcon className="h-4 w-4" />
                      </button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={onPickImage}
                      />
                    </>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={input.trim().length < 2 || busy}
                  aria-label="Send"
                  className="grid h-11 w-11 place-items-center rounded-full bg-accent text-white transition hover:bg-accent-strong active:scale-95 disabled:opacity-40"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5 -translate-x-px"
                  >
                    <path d="M22 2 11 13" />
                    <path d="M22 2 15 22l-4-9-9-4z" />
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
