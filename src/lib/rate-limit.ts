import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * PostgreSQL-backed fixed-window limiter. The caller should pass a short,
 * route-specific namespace and the intended request budget.
 *
 * IP addresses are hashed before storage. Ensure the deployment platform
 * overwrites x-forwarded-for; do not trust arbitrary client-supplied proxy
 * headers on a self-hosted deployment.
 */
export async function rateLimit(
  req: NextRequest,
  namespace: string,
  limit: number,
  windowMs: number
): Promise<NextResponse | null> {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip =
    req.headers.get("x-real-ip") ||
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    "unknown";
  const secret = process.env.NEXTAUTH_SECRET;
  if (process.env.NODE_ENV === "production" && !secret) {
    console.error("NEXTAUTH_SECRET is required for rate-limit key hashing");
    return NextResponse.json({ error: "Service configuration error" }, { status: 503 });
  }

  const key = createHash("sha256")
    .update(`${secret || "development-rate-limit"}:${namespace}:${ip}`)
    .digest("hex");

  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "ApiRateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, NOW())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "ApiRateLimit"."windowStart" <= NOW() - (${windowMs} * INTERVAL '1 millisecond')
        THEN 1
        ELSE "ApiRateLimit"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "ApiRateLimit"."windowStart" <= NOW() - (${windowMs} * INTERVAL '1 millisecond')
        THEN NOW()
        ELSE "ApiRateLimit"."windowStart"
      END
    RETURNING "count"
  `;

  if ((rows[0]?.count ?? limit + 1) > limit) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(windowMs / 1000)) },
      }
    );
  }
  return null;
}
