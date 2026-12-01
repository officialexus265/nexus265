import { createHash } from "crypto";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

async function loginRateLimited(
  headers: Record<string, string | string[] | undefined>,
  email: string
): Promise<boolean> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return true;

  const rawForwarded = headers["x-forwarded-for"];
  const forwarded = Array.isArray(rawForwarded) ? rawForwarded[0] : rawForwarded;
  const rawRealIp = headers["x-real-ip"];
  const realIp = Array.isArray(rawRealIp) ? rawRealIp[0] : rawRealIp;
  const ip = realIp || forwarded?.split(",")[0]?.trim() || "unknown";
  const keys = [
    {
      key: createHash("sha256").update(`${secret}:auth-ip:${ip}`).digest("hex"),
      limit: 50,
    },
    {
      key: createHash("sha256")
        .update(`${secret}:auth-identity:${ip}:${email}`)
        .digest("hex"),
      limit: 10,
    },
    {
      // A per-account bucket prevents attackers from bypassing throttling with many IPs.
      key: createHash("sha256")
        .update(`${secret}:auth-email:${email}`)
        .digest("hex"),
      limit: 15,
    },
  ];

  for (const item of keys) {
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "ApiRateLimit" ("key", "count", "windowStart")
      VALUES (${item.key}, 1, NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "ApiRateLimit"."windowStart" <= NOW() - (900000 * INTERVAL '1 millisecond')
          THEN 1
          ELSE "ApiRateLimit"."count" + 1
        END,
        "windowStart" = CASE
          WHEN "ApiRateLimit"."windowStart" <= NOW() - (900000 * INTERVAL '1 millisecond')
          THEN NOW()
          ELSE "ApiRateLimit"."windowStart"
        END
      RETURNING "count"
    `;
    if ((rows[0]?.count ?? item.limit + 1) > item.limit) return true;
  }
  return false;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email.trim().toLowerCase();

        try {
          if (await loginRateLimited(req.headers || {}, email)) return null;
        } catch (error) {
          // Fail closed if the database-backed login limiter is unavailable.
          console.error("[auth] Login rate limiter unavailable", error);
          return null;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const valid = await bcrypt.compare(credentials.password, user.password);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        (token as typeof token & { role?: string }).role =
          (user as typeof user & { role?: string }).role ?? "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const sessionUser = session.user as typeof session.user & {
          id?: string;
          role?: string;
        };
        sessionUser.id = token.id as string;
        sessionUser.role =
          (token as typeof token & { role?: string }).role ?? "user";
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
