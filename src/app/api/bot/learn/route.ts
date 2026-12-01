import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { saveBotTrainingAnswer } from "@/lib/bot-training";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = await rateLimit(req, "bot-learn", 20, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024) return NextResponse.json({ error: "Training request is too large" }, { status: 413 });
    const body = await req.json();
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const answer = typeof body.answer === "string" ? body.answer.trim() : "";
    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
    }
    if (question.length > 500 || answer.length > 4000) {
      return NextResponse.json({ error: "Question or answer is too long" }, { status: 400 });
    }

    const result = await saveBotTrainingAnswer(question, answer);
    return NextResponse.json({ ok: true, ...result }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[bot/learn POST]", error);
    return NextResponse.json({ error: "Unable to save bot training answer" }, { status: 500 });
  }
}
