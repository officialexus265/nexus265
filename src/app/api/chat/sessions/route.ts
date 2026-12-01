import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { createVisitorSessionToken, readVisitorSessionToken } from "@/lib/chat-session";

const VISITOR_COOKIE = "nexus_chat_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const sessions = await prisma.chatSession.findMany({
      orderBy: { updatedAt: "desc" },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    return NextResponse.json(sessions, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[chat/sessions GET]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimit(req, "chat-session-create", 10, 600000);
    if (limited) return limited;

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 512 * 1024) return NextResponse.json({ error: "Chat history is too large" }, { status: 413 });
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "Visitor";
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : null;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const history = Array.isArray(body.history)
      ? body.history.slice(-100).flatMap((entry: unknown, index: number) => {
          if (!entry || typeof entry !== "object") return [];
          const item = entry as { sender?: unknown; body?: unknown };
          const sender = item.sender === "bot" || item.sender === "visitor" ? item.sender : null;
          const text = typeof item.body === "string" ? item.body.trim().slice(0, 4000) : "";
          return sender && text
            ? [{ sender, body: text, createdAt: new Date(Date.now() + index) }]
            : [];
        })
      : [];

    const existingSessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const cookieSessionId = readVisitorSessionToken(req.cookies.get(VISITOR_COOKIE)?.value);
    if (existingSessionId && cookieSessionId !== existingSessionId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const chat = existingSessionId
      ? await prisma.chatSession.update({
          where: { id: existingSessionId },
          data: {
            visitorName: name || "Visitor",
            visitorEmail: email || null,
            status: "open",
            messages: {
              create: history.length
                ? history
                : message ? [{ sender: "visitor", body: message }] : [],
            },
          },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : await prisma.chatSession.create({
          data: {
            visitorName: name || "Visitor",
            visitorEmail: email || null,
            status: "open",
            messages: {
              create: history.length
                ? history
                : message ? [{ sender: "visitor", body: message }] : [],
            },
          },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        });

    const response = NextResponse.json(chat, { status: 201 });
    response.cookies.set(VISITOR_COOKIE, createVisitorSessionToken(chat.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[chat/sessions POST]", error);
    return NextResponse.json({ error: "Failed to start chat" }, { status: 500 });
  }
}
