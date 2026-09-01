import { NextRequest } from "next/server";
import { supabase, DOC_ID } from "@/lib/supabase";
import {
  openrouter,
  embedQuestion,
  ANSWER_MODEL,
  TRANSLATE_MODEL,
} from "@/lib/openrouter";
import {
  SYSTEM_PROMPT,
  CASE_SYSTEM_PROMPT,
  CASE_LOG_MARKER,
} from "@/lib/prompts";
import { isSensitive } from "@/lib/sensitive";
import {
  sessionHash,
  clientIp,
  newSid,
  sidSetCookie,
  SID_COOKIE,
} from "@/lib/session";
import type { Citation, MetaEvent, Source, Turn } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const SCORE_FLOOR = Number(process.env.SCORE_FLOOR ?? "0.018");
const RATE_LIMIT = Number(process.env.RATE_LIMIT ?? "20");
const MAX_HISTORY_TURNS = 8;
const MAX_IMAGE_BYTES = 5_800_000; // ~4MB image as base64

// steers case-mode retrieval toward the discipline machinery even when the
// member's own words don't use contract vocabulary
const CASE_TOPIC_TERMS =
  "discipline discharge suspension warning write-up grievance arbitration time limits procedure notice";

type Row = {
  id: number;
  article: string | null;
  article_title: string | null;
  section: string | null;
  page: number | null;
  content: string;
  score: number;
};

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function jsonRes(status: number, data: unknown, extra?: HeadersInit) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extra },
  });
}

// The chunks and their keyword index are English, so non-English questions
// are translated before retrieval (generation still sees the original and
// replies in the member's language). The heuristic errs toward translating:
// a needless pass on short English text just returns it unchanged.
const ENGLISH_HINT_RX =
  /\b(the|a|an|is|are|do|does|did|how|what|when|where|why|who|can|could|my|i|you|your|get|got|much|many|day|days|pay|paid|time|off|work|if|for|to|of|and|or|in|on|at)\b/i;

function needsTranslation(text: string): boolean {
  if (/[^\x00-\x7F]/.test(text.replace(/[’‘“”…]/g, ""))) return true;
  return !ENGLISH_HINT_RX.test(text);
}

async function translateForSearch(text: string): Promise<string> {
  try {
    const res = await openrouter().chat.completions.create({
      model: TRANSLATE_MODEL,
      max_tokens: 400,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Translate the user's text to English for a search engine. If it is already English, return it unchanged. Output only the translation, nothing else.",
        },
        { role: "user", content: text },
      ],
    });
    const out = res.choices[0]?.message?.content?.trim();
    return out || text;
  } catch (e) {
    console.error("search translation failed:", e);
    return text; // degrade gracefully to the original text
  }
}

function parseHistory(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  const turns: Turn[] = [];
  for (const t of raw.slice(-MAX_HISTORY_TURNS)) {
    if (
      t &&
      (t.role === "user" || t.role === "assistant") &&
      typeof t.content === "string" &&
      t.content.length > 0
    ) {
      turns.push({ role: t.role, content: t.content.slice(0, 4000) });
    }
  }
  return turns;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const caseMode = body?.mode === "case";
  const question =
    typeof body?.question === "string" ? body.question.trim() : "";
  const maxLen = caseMode ? 1000 : 300;
  if (question.length < 2 || question.length > maxLen) {
    return jsonRes(400, { error: "bad_question" });
  }
  const history = parseHistory(body?.history);

  // uploaded write-up photo: case mode only, processed for this request and
  // never stored anywhere
  let image: string | null = null;
  if (caseMode && typeof body?.image === "string") {
    if (
      !body.image.startsWith("data:image/") ||
      body.image.length > MAX_IMAGE_BYTES
    ) {
      return jsonRes(400, { error: "bad_image" });
    }
    image = body.image;
  }

  // ---- session + rate limit -----------------------------------------------
  let sid = req.cookies.get(SID_COOKIE)?.value;
  const isNewSid = !sid;
  if (!sid) sid = newSid();
  const hash = sessionHash(clientIp(req), sid);
  const cookieHeader: HeadersInit = isNewSid
    ? { "Set-Cookie": sidSetCookie(sid) }
    : {};

  const { data: count, error: countErr } = await supabase().rpc(
    "count_questions_today",
    { p_session_hash: hash }
  );
  if (!countErr && typeof count === "number" && count >= RATE_LIMIT) {
    return jsonRes(429, { error: "rate_limit" }, cookieHeader);
  }

  // ---- retrieval ----------------------------------------------------------
  // Follow-ups like "full-time" retrieve nothing on their own, so the search
  // query folds in the user's recent turns for context.
  const priorUserTurns = history
    .filter((t) => t.role === "user")
    .map((t) => t.content);
  let userQueryText = [...priorUserTurns.slice(-2), question]
    .join("\n")
    .slice(-700);
  if (needsTranslation(userQueryText)) {
    userQueryText = await translateForSearch(userQueryText);
  }
  const queryText = caseMode
    ? `${CASE_TOPIC_TERMS}\n${userQueryText}`
    : userQueryText;

  let rows: Row[] = [];
  try {
    const embedding = await embedQuestion(queryText);
    const { data, error } = await supabase().rpc("hybrid_search", {
      query_text: queryText,
      query_embedding: embedding,
      filter_doc_id: DOC_ID,
      match_count: caseMode ? 8 : 6,
      rrf_k: 50,
    });
    if (error) throw error;
    rows = (data as Row[]) ?? [];
  } catch (e) {
    console.error("retrieval failed:", e);
    return jsonRes(500, { error: "search_failed" }, cookieHeader);
  }

  const topScore = rows[0]?.score ?? 0;
  const survivors = rows.filter((r) => r.score >= SCORE_FLOOR && r.article);

  const citations: Citation[] = survivors.map((r) => ({
    article: r.article!,
    articleTitle: r.article_title,
    section: r.section,
    page: r.page ?? 0,
  }));
  const sources: Source[] = survivors.map((r, i) => ({
    ...citations[i],
    content: r.content,
    score: r.score,
  }));
  const citationsText = citations
    .map((c) => [c.article, c.section, `p.${c.page}`].filter(Boolean).join(" "))
    .join("; ");

  // ---- log every question (the failure log IS the roadmap). Case-mode
  // content is deliberately NOT logged: members' discipline situations are
  // nobody's data. The marker row keeps rate limiting working.
  let queryId: number | null = null;
  try {
    const { data, error } = await supabase().rpc("log_query", {
      p_question: caseMode ? CASE_LOG_MARKER : question,
      p_top_score: topScore,
      p_citations: caseMode ? null : citationsText || null,
      p_session_hash: hash,
    });
    if (error) throw error;
    if (typeof data === "number") queryId = data;
  } catch (e) {
    console.error("query log failed:", e); // never block the answer on logging
  }

  const banner =
    caseMode ||
    isSensitive(
      queryText,
      survivors.map((r) => r.article)
    );
  const meta: MetaEvent = {
    queryId,
    refusal: survivors.length === 0,
    banner,
    citations,
    sources,
  };

  const headers = new Headers({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    ...cookieHeader,
  });

  // ---- refusal path: nothing above the floor → the model is never called
  if (survivors.length === 0) {
    return new Response(sse("meta", meta) + sse("done", {}), { headers });
  }

  const excerpts = survivors
    .map((r, i) => {
      const cite = [r.article, r.article_title, r.section, `p. ${r.page}`]
        .filter(Boolean)
        .join(" | ");
      return `[${i + 1}] ${cite}\n${r.content}`;
    })
    .join("\n\n---\n\n");

  const finalText = `Contract excerpts:\n\n${excerpts}\n\nQuestion: ${question}`;
  const finalMessage = image
    ? {
        role: "user" as const,
        content: [
          { type: "text" as const, text: finalText },
          { type: "image_url" as const, image_url: { url: image } },
        ],
      }
    : { role: "user" as const, content: finalText };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(sse("meta", meta)));
      try {
        const completion = await openrouter().chat.completions.create({
          model: ANSWER_MODEL,
          stream: true,
          max_tokens: caseMode ? 700 : 500,
          temperature: 0,
          messages: [
            {
              role: "system",
              content: caseMode ? CASE_SYSTEM_PROMPT : SYSTEM_PROMPT,
            },
            ...history,
            finalMessage,
          ],
        });
        for await (const chunk of completion) {
          const text = chunk.choices[0]?.delta?.content;
          if (text) controller.enqueue(encoder.encode(sse("delta", { text })));
        }
        controller.enqueue(encoder.encode(sse("done", {})));
      } catch (e) {
        console.error("generation failed:", e);
        controller.enqueue(
          encoder.encode(
            sse("error", {
              message: "The answer engine hit a problem. Try again in a minute.",
            })
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers });
}
