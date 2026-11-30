import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";

type Presence = {
  online: boolean;
  busy: boolean;
  activeSessionId: string | null;
  updatedAt: number;
};

const g = globalThis as unknown as { __nexusPresence?: Presence };
if (!g.__nexusPresence) {
  g.__nexusPresence = { online: false, busy: false, activeSessionId: null, updatedAt: 0 };
}

export async function GET() {
  const p = g.__nexusPresence!;
  const stale = Date.now() - p.updatedAt > 45_000;
  const online = !stale && p.online;
  const busy = !stale && p.busy;
  const admin = await getAdminSession();

  return NextResponse.json(
    admin
      ? { online, busy, activeSessionId: !stale ? p.activeSessionId : null }
      : { online, busy },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    g.__nexusPresence = {
      online: body.online !== false,
      busy: !!body.busy,
      activeSessionId: typeof body.activeSessionId === "string" ? body.activeSessionId : null,
      updatedAt: Date.now(),
    };
    return NextResponse.json({ online: g.__nexusPresence.online, busy: g.__nexusPresence.busy });
  } catch (error) {
    console.error("[chat/presence POST]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
