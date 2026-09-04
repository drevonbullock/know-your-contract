import type { Source } from "@/lib/types";
import { citationLabel } from "@/lib/types";
import { ChevronIcon } from "@/components/icons";

export default function SourceBlock({ source }: { source: Source }) {
  return (
    <details className="rounded-2xl border border-line bg-surface-2 shadow-[var(--shadow-sm)]">
      <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-[13px] font-semibold text-foreground/90">
        <span aria-hidden className="disclosure-arrow text-muted">
          <ChevronIcon className="h-3 w-3" />
        </span>
        <span>{citationLabel(source)}</span>
      </summary>
      <div className="border-t border-line px-4 py-3">
        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-foreground/80">
          {source.content}
        </p>
      </div>
    </details>
  );
}
