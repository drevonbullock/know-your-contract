import { MarkIcon, SparkIcon } from "@/components/icons";

// The agent message card: white panel with the header row + "AI Agent" badge.
export default function AgentCard({
  children,
  className = "",
  onDismiss,
}: {
  children: React.ReactNode;
  className?: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={`rounded-3xl border border-line bg-surface p-4 shadow-[var(--shadow-md)] sm:p-5 ${className}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span
          aria-hidden
          className="grid h-6 w-6 place-items-center rounded-full border border-line bg-surface-2 text-badge-fg"
        >
          <MarkIcon className="h-3 w-3" />
        </span>
        <span className="text-sm font-semibold text-foreground">
          Know Your Contract
        </span>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-badge-bg px-2.5 py-1 text-[11px] font-semibold text-badge-fg">
          <SparkIcon className="h-2.5 w-2.5" />
          AI Agent
        </span>
        {onDismiss && (
          <button
            type="button"
            aria-label="Dismiss"
            onClick={onDismiss}
            className="-mr-1 rounded-full p-1 text-muted transition hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
