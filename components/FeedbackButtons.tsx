"use client";

import { useState } from "react";
import { ThumbUpIcon, ThumbDownIcon } from "@/components/icons";

export default function FeedbackButtons({ queryId }: { queryId: number }) {
  const [voted, setVoted] = useState<null | boolean>(null);

  async function vote(helpful: boolean) {
    if (voted !== null) return;
    setVoted(helpful);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryId, helpful }),
      });
    } catch {
      // vote is best-effort; the UI acknowledgment is enough
    }
  }

  if (voted !== null) {
    return (
      <p className="text-xs text-muted">
        {voted ? "Thanks, glad it helped." : "Thanks, this helps us improve."}
      </p>
    );
  }

  return (
    <div className="flex items-center gap-1 text-muted">
      <span className="mr-1 text-xs">Did this help?</span>
      <button
        type="button"
        onClick={() => vote(true)}
        aria-label="Yes, this helped"
        className="rounded-lg p-2 transition hover:bg-surface-2 hover:text-foreground active:scale-90"
      >
        <ThumbUpIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => vote(false)}
        aria-label="No, this didn't help"
        className="rounded-lg p-2 transition hover:bg-surface-2 hover:text-foreground active:scale-90"
      >
        <ThumbDownIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
