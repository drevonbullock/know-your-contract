export type StatusKind =
  | "searching"
  | "hold"
  | "review"
  | "writing"
  | "done"
  | "refused"
  | "blocked";

const STYLE: Record<
  StatusKind,
  { rgb: string; label: string; icon: React.ReactNode }
> = {
  searching: {
    rgb: "45 212 191",
    label: "Searching the contract",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
        <path d="M12 2a10 10 0 1 0 0 20V2z" />
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  hold: {
    rgb: "96 165 250",
    label: "Hold on…",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
        <rect x="7" y="7" width="10" height="10" rx="2" />
      </svg>
    ),
  },
  review: {
    rgb: "234 179 8",
    label: "In review",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M9 4h6v3H9z" fill="currentColor" stroke="none" />
        <path d="M9 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H15" />
      </svg>
    ),
  },
  writing: {
    rgb: "167 139 250",
    label: "Writing it up",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 3 22l1.5-4.5z" />
      </svg>
    ),
  },
  done: {
    rgb: "52 211 153",
    label: "Done",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="m4.5 12.5 5 5 10-11" />
      </svg>
    ),
  },
  refused: {
    rgb: "244 114 182",
    label: "Not in the contract",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M6 12h12" />
      </svg>
    ),
  },
  blocked: {
    rgb: "248 113 113",
    label: "Blocked",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    ),
  },
};

export default function StatusPill({
  kind,
  label,
  live = false,
}: {
  kind: StatusKind;
  label?: string;
  live?: boolean;
}) {
  const s = STYLE[kind];
  return (
    <span
      className={`pill ${live ? "pill-live" : ""}`}
      style={{ "--pc": s.rgb } as React.CSSProperties}
    >
      <span className="pill-icon" aria-hidden>
        {s.icon}
      </span>
      {label ?? s.label}
    </span>
  );
}
