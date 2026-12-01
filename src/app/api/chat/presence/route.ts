import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const PRESENCE_ID = "default";
const PRESENCE_TTL_MS = 45_000;

export async function GET() {
  try {
    const [presence, admin] = await Promise.all([
      prisma.chatPresence.findUnique({ where: { id: PRESENCE_ID } }),
      getAdminSession(),
    ]);

    const isFresh =
      !!presence && Date.now() - presence.updatedAt.getTime() <= PRESENCE_TTL_MS;
    const online = isFresh && presence.online;
    const busy = isFresh && presence.busy;

    return NextResponse.json(
      admin
        ? {
            online,
            busy,
            activeSessionId: isFresh ? presence.activeSessionId : null,
          }
        : { online, busy },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[chat/presence GET]", error);
    return NextResponse.json({ error: "Failed to read presence" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = await rateLimit(req, "chat-presence-update", 100, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 8 * 1024) return NextResponse.json({ error: "Presence request is too large" }, { status: 413 });
    const body = await req.json();
    if (body?.online !== undefined && typeof body.online !== "boolean") {
      return NextResponse.json({ error: "online must be a boolean" }, { status: 400 });
    }
    if (body?.busy !== undefined && typeof body.busy !== "boolean") {
      return NextResponse.json({ error: "busy must be a boolean" }, { status: 400 });
    }
    if (body?.activeSessionId !== undefined && body.activeSessionId !== null &&
        (typeof body.activeSessionId !== "string" || body.activeSessionId.length > 128)) {
      return NextResponse.json({ error: "Invalid active session ID" }, { status: 400 });
    }
    const online = body?.online !== false;
    const busy = online && !!body?.busy;
    const activeSessionId =
      busy && typeof body?.activeSessionId === "string"
        ? body.activeSessionId
        : null;

    const presence = await prisma.chatPresence.upsert({
      where: { id: PRESENCE_ID },
      update: { online, busy, activeSessionId },
      create: { id: PRESENCE_ID, online, busy, activeSessionId },
    });

    return NextResponse.json(
      { online: presence.online, busy: presence.busy },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[chat/presence POST]", error);
    return NextResponse.json({ error: "Failed to update presence" }, { status: 500 });
  }
}
