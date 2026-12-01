import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { readVisitorSessionToken } from "@/lib/chat-session";

const VISITOR_COOKIE = "nexus_chat_session";

function visitorOwnsSession(req: NextRequest, sessionId: string) {
  return readVisitorSessionToken(req.cookies.get(VISITOR_COOKIE)?.value) === sessionId;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = new URL(req.url).searchParams.get("sessionId");
    if (!sessionId) return NextResponse.json({ error: "sessionId required" }, { status: 400 });
    const admin = await getAdminSession();
    if (!admin && !visitorOwnsSession(req, sessionId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(messages, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[chat/messages GET]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024) return NextResponse.json({ error: "Message request is too large" }, { status: 413 });
    const body = await req.json();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const messageText = typeof body.text === "string" ? body.text.trim() : "";
    if (!sessionId || !messageText) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    if (messageText.length > 4000) return NextResponse.json({ error: "Message is too long" }, { status: 400 });

    const admin = await getAdminSession();
    const visitorOwns = visitorOwnsSession(req, sessionId);
    if (!admin && !visitorOwns) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const limited = await rateLimit(req, "chat-message-create", 30, 60000);
    if (limited) return limited;

    const chat = await prisma.chatSession.findUnique({ where: { id: sessionId }, select: { id: true } });
    if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    const sender = admin ? "admin" : "visitor";
    const message = await prisma.chatMessage.create({
      data: { sessionId, sender, body: messageText },
    });
    await prisma.chatSession.update({
      where: { id: sessionId },
      data: { status: admin ? "active" : "open", updatedAt: new Date() },
    });
    return NextResponse.json(message, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[chat/messages POST]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
