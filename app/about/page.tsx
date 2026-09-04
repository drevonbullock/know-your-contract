import type { Metadata } from "next";
import Link from "next/link";
import AboutTabs from "@/components/AboutTabs";
import Footer from "@/components/Footer";
import { MarkIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Information | Know Your Contract",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="mx-auto w-full max-w-[860px] flex-1 px-5 pb-10 sm:px-8">
        <header className="flex items-center justify-between pb-6 pt-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-badge-fg">
              <MarkIcon className="h-4 w-4" />
              <span
                aria-hidden
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500"
              />
            </span>
            <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
              Know Your Contract
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-foreground/90 transition hover:text-foreground"
          >
            Back to questions
          </Link>
        </header>

        <h1 className="rise font-display text-4xl font-bold tracking-tight text-foreground">
          Information
        </h1>
        <AboutTabs />
      </div>
      <Footer />
    </div>
  );
}
