import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { saveBotTrainingAnswer } from "@/lib/bot-training";
import { readVisitorSessionToken } from "@/lib/chat-session";

const VISITOR_COOKIE = "nexus_chat_session";

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const items = await prisma.chatPendingQuestion.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json(items, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[chat/pending GET]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 8 * 1024) return NextResponse.json({ error: "Pending question request is too large" }, { status: 413 });
    const body = await req.json();
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    if (!question || question.length > 2000) {
      return NextResponse.json({ error: "Question must be between 1 and 2000 characters" }, { status: 400 });
    }
    if (!sessionId) return NextResponse.json({ error: "sessionId required" }, { status: 400 });

    const admin = await getAdminSession();
    if (!admin && readVisitorSessionToken(req.cookies.get(VISITOR_COOKIE)?.value) !== sessionId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const limited = await rateLimit(req, "chat-pending-create", 5, 600000);
    if (limited) return limited;

    const chat = await prisma.chatSession.findUnique({ where: { id: sessionId }, select: { id: true } });
    if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    const item = await prisma.chatPendingQuestion.create({ data: { question, sessionId } });
    return NextResponse.json(item, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[chat/pending POST]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const limited = await rateLimit(req, "chat-pending-resolve", 20, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024) return NextResponse.json({ error: "Pending update is too large" }, { status: 413 });
    const body = await req.json();

    if (body.createFaq) {
      if (typeof body.question !== "string" || !body.question.trim() ||
          typeof body.answer !== "string" || !body.answer.trim()) {
        return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
      }
      await saveBotTrainingAnswer(body.question.trim().slice(0, 500), body.answer.trim().slice(0, 4000));
      await prisma.chatFaq.create({
        data: {
          question: body.question.trim().slice(0, 500),
          answer: body.answer.trim().slice(0, 4000),
          options: Array.isArray(body.options) ? body.options : [
            { label: "Talk to a human agent", action: "human" },
          ],
          sortOrder: 50,
        },
      });
    }
    if (body.id) {
      await prisma.chatPendingQuestion.update({
        where: { id: String(body.id) },
        data: { resolved: true },
      });
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[chat/pending PUT]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
