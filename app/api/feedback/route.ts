import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const queryId = body?.queryId;
  const helpful = body?.helpful;
  if (typeof queryId !== "number" || typeof helpful !== "boolean") {
    return new Response(JSON.stringify({ error: "bad_request" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // record_feedback only fills a null vote — a second call is a silent no-op
  const { error } = await supabase().rpc("record_feedback", {
    p_query_id: queryId,
    p_helpful: helpful,
  });
  if (error) {
    console.error("feedback failed:", error);
    return new Response(JSON.stringify({ error: "feedback_failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
  return new Response(null, { status: 204 });
}
