"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AgentCard from "@/components/AgentCard";
import { FileTextIcon, InfoIcon, ShieldIcon } from "@/components/icons";

type Tab = "about" | "disclaimer";

const ASK_TOPICS = [
  "Pay rates and raises",
  "Overtime",
  "Shift differentials",
  "Holidays",
  "Vacation",
  "Sick leave",
  "Paid and unpaid leave",
  "Seniority and layoffs",
  "Job security",
  "Probation",
  "Weekend scheduling",
  "Grievances and arbitration",
  "Discipline and discharge",
  "Severance",
  "Benefit and pension funds",
  "Union rights",
];

export default function AboutTabs() {
  const [tab, setTab] = useState<Tab>("about");

  useEffect(() => {
    const readHash = () => {
      if (window.location.hash === "#disclaimer") setTab("disclaimer");
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  const tabButton = (value: Tab, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setTab(value)}
      className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
        tab === value
          ? "bg-accent text-white"
          : "border border-line bg-surface text-foreground/80 hover:text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="mt-6 max-w-[680px]">
      <div className="flex flex-wrap gap-2">
        {tabButton("about", "About the tool", <InfoIcon className="h-4 w-4" />)}
        {tabButton(
          "disclaimer",
          "Disclaimer",
          <ShieldIcon className="h-4 w-4" />
        )}
      </div>

      {tab === "about" ? (
        <div key="about" className="rise mt-5 space-y-4">
          <AgentCard>
            <div className="space-y-4 text-[15px] leading-relaxed text-foreground/90">
              <p>
                Ask a question in plain English and this AI searches the full
                text of the contract, then answers with the exact article,
                section, and page it came from, plus the contract&apos;s own
                wording so you can read it yourself.
              </p>
              <p>
                The contract loaded is the collective bargaining agreement
                between the League of Voluntary Hospitals and Homes of New York
                and 1199SEIU United Healthcare Workers East, covering October
                1, 2021 through September 30, 2024 (the printed booklet
                edition). Page numbers in answers match the printed booklet.
              </p>
              <p>
                If the answer isn&apos;t in the contract text, the tool says
                so. It never guesses and never gives advice. What to do about
                your situation is a conversation for your delegate.
              </p>
              <p className="text-[13px] text-muted">
                Limits: 20 questions per day. Questions are logged anonymously
                (no names, no raw IP addresses) so the tool can improve. Your
                question history is saved only on your own device.
              </p>
            </div>
          </AgentCard>
          <AgentCard>
            <div className="space-y-3 text-[15px] leading-relaxed text-foreground/90">
              <p className="font-semibold text-white">What can I ask about?</p>
              <p className="text-[13.5px] text-muted">
                Answers come from the printed contract booklet. The book
                covers:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ASK_TOPICS.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-foreground/85"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <p className="text-[13.5px] text-muted">
                Not in the book, so it can&apos;t answer: your personal
                balances or pay stubs, each hospital&apos;s own internal
                policies, health plan details (those live with the benefit
                fund), and laws outside the contract. Your delegate or HR
                handles those.
              </p>
            </div>
          </AgentCard>
        </div>
      ) : (
        <div key="disclaimer" className="rise mt-5 space-y-4">
          <AgentCard>
            <div className="space-y-4 text-[15px] leading-relaxed text-foreground/90">
              <p>
                Know Your Contract is an independent tool that anyone can use,
                free. It exists for one reason: to help employees and delegates
                find what the contract says, faster.
              </p>
              <p>
                It is not affiliated with, endorsed by, or sponsored by any
                union or employer. Nobody paid for it, and nobody official
                signed off on it.
              </p>
              <p>
                It is not legal advice, and it does not replace your delegate
                or your union representative. Some contract rights come with
                strict time limits. Always confirm with your delegate before
                you act on any answer.
              </p>
              <p>
                Answers are generated from the contract&apos;s own text and can
                contain mistakes. Every answer shows the exact article and page
                it came from, so you can check the source yourself. When in
                doubt, the printed contract wins.
              </p>
              <p className="text-[13px] text-muted">
                Questions are logged anonymously to improve the tool. Your chat
                history is saved only on your own device, and you can clear it
                any time. Case prep is even more private: what you type or
                photograph there is never stored on our servers and never
                written to the question log.
              </p>
            </div>
          </AgentCard>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href="https://kfwykfwhykltcdmkjeef.supabase.co/storage/v1/object/public/docs/contract-2021-2024.pdf"
          target="_blank"
          rel="noopener"
          className="flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-semibold text-foreground/90 transition hover:text-white"
        >
          <FileTextIcon className="h-4 w-4" />
          Read the full contract (PDF)
        </a>
        <Link
          href="/"
          className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent-strong active:scale-[0.99]"
        >
          Ask a question
        </Link>
      </div>
    </div>
  );
}
