import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_VERSION = "v1";

/** Create an integrity-protected visitor credential bound to one chat session. */
export function createVisitorSessionToken(sessionId: string): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is required for visitor chat sessions");
  const payload = `${COOKIE_VERSION}.${sessionId}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

/** Verify the signed cookie and return its session ID, or null when invalid. */
export function readVisitorSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== COOKIE_VERSION || !parts[1] || !parts[2]) return null;

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let supplied: Buffer;
  try {
    supplied = Buffer.from(parts[2], "base64url");
  } catch {
    return null;
  }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return parts[1];
}
