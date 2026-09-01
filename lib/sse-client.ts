// Client-side SSE parser for POST streams (EventSource can't POST).
export type SseHandlers = {
  [event: string]: (data: unknown) => void;
};

export class AskError extends Error {
  status: number;
  constructor(status: number) {
    super(`ask failed: ${status}`);
    this.status = status;
  }
}

export async function askStream(
  question: string,
  history: { role: "user" | "assistant"; content: string }[],
  handlers: SseHandlers,
  opts?: { mode?: "case"; image?: string | null }
): Promise<void> {
  const res = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      history,
      ...(opts?.mode ? { mode: opts.mode } : {}),
      ...(opts?.image ? { image: opts.image } : {}),
    }),
  });
  if (!res.ok || !res.body) throw new AskError(res.status);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const blocks = buf.split("\n\n");
    buf = blocks.pop() ?? "";
    for (const block of blocks) {
      let event = "message";
      let data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event: ")) event = line.slice(7).trim();
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      if (!data) continue;
      try {
        handlers[event]?.(JSON.parse(data));
      } catch {
        // malformed block — skip rather than kill the stream
      }
    }
  }
}
