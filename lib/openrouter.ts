import "server-only";
import OpenAI from "openai";

// One OpenRouter key runs the whole product: embeddings for retrieval and
// Claude Haiku for generation, both through the OpenAI-compatible API.
// Lazy singleton — the SDK constructor throws on a missing key, which would
// otherwise break `next build` on machines without secrets.
let client: OpenAI | null = null;

export function openrouter(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");
    client = new OpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey });
  }
  return client;
}

// Must match the model that embedded the chunks at ingest (1536 dims).
export const EMBED_MODEL = "openai/text-embedding-3-small";

// Haiku tier on purpose: retrieve-and-summarize-with-citation doesn't need
// a bigger model, and it keeps each question around half a cent.
export const ANSWER_MODEL =
  process.env.ANSWER_MODEL ?? "anthropic/claude-haiku-4.5";

// Search translation is a stronger tier: Haiku mistranslates lower-resource
// languages (Haitian Creole "konje" came back as "horses"), and a poisoned
// search query ruins the whole answer. The call is under 200 tokens, so the
// bigger model costs a fraction of a cent and only runs on non-English turns.
export const TRANSLATE_MODEL =
  process.env.TRANSLATE_MODEL ?? "anthropic/claude-sonnet-5";

export async function embedQuestion(question: string): Promise<number[]> {
  const res = await openrouter().embeddings.create(
    { model: EMBED_MODEL, input: question },
    { signal: AbortSignal.timeout(20_000) }
  );
  return res.data[0].embedding;
}
