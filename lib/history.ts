import type { MetaEvent } from "@/lib/types";

// Device-local chat history. No accounts, nothing leaves the phone.
// An item is a whole conversation thread; follow-ups update the same item.
export type HistoryExchange = {
  question: string;
  answer: string;
  meta: MetaEvent | null;
};

export type HistoryItem = {
  id: string;
  question: string; // first question, used as the sidebar label
  thread: HistoryExchange[];
  ts: number;
  mode?: "case";
};

const KEY = "kyc_history_v1";
const CAP = 50;

type LegacyItem = HistoryItem & Partial<HistoryExchange>;

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as LegacyItem[]) : [];
    if (!Array.isArray(list)) return [];
    // migrate single-exchange items saved before threads existed
    return list.map((item) =>
      Array.isArray(item.thread)
        ? item
        : {
            id: item.id,
            question: item.question,
            ts: item.ts,
            thread: [
              {
                question: item.question,
                answer: item.answer ?? "",
                meta: item.meta ?? null,
              },
            ],
          }
    );
  } catch {
    return [];
  }
}

export function upsertHistoryItem(item: HistoryItem): HistoryItem[] {
  const rest = loadHistory().filter((h) => h.id !== item.id);
  const list = [item, ...rest].slice(0, CAP);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage full or blocked; history is a convenience, not a requirement
  }
  return list;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to do
  }
}

export function relativeTime(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
