import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Anon key + RLS: this client can only call the four SECURITY DEFINER
// functions (hybrid_search, log_query, record_feedback,
// count_questions_today). It has zero direct table access.
// Lazy singleton so `next build` works on machines without secrets.
let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL / SUPABASE_ANON_KEY not set");
    }
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

export const DOC_ID = process.env.DOC_ID ?? "league-cba-2021-2024";
