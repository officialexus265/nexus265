import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_VERSION = "v1";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;
const MAX_FUTURE_SKEW_SECONDS = 60;

/** Create a time-limited, integrity-protected visitor credential bound to one chat session. */
export function createVisitorSessionToken(sessionId: string, nowMs = Date.now()): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is required for visitor chat sessions");
  if (!sessionId || sessionId.length > 128) throw new Error("Invalid visitor chat session ID");

  const issuedAt = Math.floor(nowMs / 1000);
  const payload = `${COOKIE_VERSION}.${issuedAt}.${sessionId}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

/** Verify the signed cookie and return its session ID, or null when invalid or expired. */
export function readVisitorSessionToken(token: string | undefined, nowMs = Date.now()): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== COOKIE_VERSION || !parts[1] || !parts[2] || !parts[3]) return null;

  const issuedAt = Number(parts[1]);
  const now = Math.floor(nowMs / 1000);
  if (!Number.isSafeInteger(issuedAt) || issuedAt <= 0) return null;
  if (issuedAt > now + MAX_FUTURE_SKEW_SECONDS || now - issuedAt > TOKEN_TTL_SECONDS) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(parts[3])) return null;

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const supplied = Buffer.from(parts[3], "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return parts[2];
}
