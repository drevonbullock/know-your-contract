import "server-only";
import { createHash, randomUUID } from "crypto";

export const SID_COOKIE = "sid";

// Rate-limit key: IP + a long-lived cookie, hashed so the queries log never
// stores a raw IP. Clearing cookies alone doesn't reset the day's count
// (still same IP); switching networks alone doesn't either (still same sid).
export function sessionHash(ip: string, sid: string): string {
  const salt = process.env.SESSION_SALT ?? "";
  return createHash("sha256").update(`${ip}:${sid}:${salt}`).digest("hex");
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : "local";
}

export function newSid(): string {
  return randomUUID();
}

export function sidSetCookie(sid: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SID_COOKIE}=${sid}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`;
}
