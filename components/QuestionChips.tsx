"use client";

// Every seeded question is verified to retrieve a strong, citable answer.
// Never seed a question the contract can't answer.
const CHIPS: { label: string; question: string }[] = [
  {
    label: "Can they make me work every weekend?",
    question: "How often can I be scheduled to work weekends?",
  },
  {
    label: "What's the shift differential for nights?",
    question: "How much extra do I get for working evenings or nights?",
  },
  {
    label: "How many paid holidays do I get?",
    question: "How many paid holidays do I get each year?",
  },
  {
    label: "How many weeks of vacation do I get?",
    question: "How many weeks of vacation do I get?",
  },
  {
    label: "How do I file a grievance?",
    question: "How do I file a grievance and what are the deadlines?",
  },
  {
    label: "When does overtime kick in?",
    question: "When do I get overtime and how much does it pay?",
  },
];

export default function QuestionChips({
  onAsk,
  disabled,
}: {
  onAsk: (question: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {CHIPS.map((chip) => (
        <button
          key={chip.label}
          type="button"
          disabled={disabled}
          onClick={() => onAsk(chip.question)}
          className="min-h-[76px] rounded-2xl border border-line bg-surface p-4 text-left text-[13.5px] font-medium leading-snug text-foreground/90 shadow-[var(--shadow-sm)] transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[var(--shadow-md)] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
