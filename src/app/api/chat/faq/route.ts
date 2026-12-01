import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { saveBotTrainingAnswer } from "@/lib/bot-training";
import { rateLimit } from "@/lib/rate-limit";

const DEFAULT_MENU = [
  {
    question: "Browse my websites",
    answer:
      "You can explore all my live projects on the home page, or check projects marked for sale.",
    options: [
      { label: "Go to websites", href: "/#websites" },
      { label: "Projects for sale", href: "/selling" },
      { label: "Talk to a human agent", action: "human" },
    ],
    sortOrder: 1,
  },
  {
    question: "Hire you for a project",
    answer:
      "Great! I build custom websites, SaaS, dashboards and more. Share a short brief or jump to the contact form.",
    options: [
      { label: "Open contact / hire form", href: "/contact#hire" },
      { label: "Talk to a human agent", action: "human" },
    ],
    sortOrder: 2,
  },
  {
    question: "Buy a project",
    answer:
      "Projects for sale are listed with prices. You can view demos and negotiate.",
    options: [
      { label: "View for-sale projects", href: "/selling" },
      { label: "Talk to a human agent", action: "human" },
    ],
    sortOrder: 3,
  },
  {
    question: "Talk to a human agent",
    answer:
      "Connecting you to the developer. Type your message below and they'll reply as soon as possible.",
    options: [{ label: "Talk to a human agent", action: "human" }],
    sortOrder: 4,
  },
];

export async function GET() {
  try {
    let faqs = await prisma.chatFaq.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
    });

    if (faqs.length === 0) {
      // seed defaults once
      await prisma.chatFaq.createMany({
        data: DEFAULT_MENU.map((f) => ({
          question: f.question,
          answer: f.answer,
          options: f.options,
          sortOrder: f.sortOrder,
        })),
      });
      faqs = await prisma.chatFaq.findMany({
        where: { isActive: true, parentId: null },
        orderBy: { sortOrder: "asc" },
      });
    }

    return NextResponse.json(faqs);
  } catch (e) {
    console.error(e);
    // DB not ready — return static defaults
    return NextResponse.json(
      DEFAULT_MENU.map((f, i) => ({
        id: `default-${i}`,
        ...f,
        parentId: null,
        isActive: true,
      }))
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const limited = await rateLimit(req, "chat-faq-write", 30, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 64 * 1024) return NextResponse.json({ error: "FAQ request is too large" }, { status: 413 });
    const body = await req.json();
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const answer = typeof body.answer === "string" ? body.answer.trim() : "";
    if (!question || !answer || question.length > 500 || answer.length > 4000) {
      return NextResponse.json(
        { error: "A question (max 500 characters) and answer (max 4000 characters) are required" },
        { status: 400 }
      );
    }

    const faq = await prisma.chatFaq.create({
      data: {
        question,
        answer,
        options: body.options || [],
        parentId: body.parentId || null,
        sortOrder: body.sortOrder ?? 0,
        isActive: body.isActive !== false,
      },
    });
    if (!body.parentId && body.isActive !== false) {
      await saveBotTrainingAnswer(question, answer);
    }
    return NextResponse.json(faq, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const limited = await rateLimit(req, "chat-faq-write", 30, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 64 * 1024) return NextResponse.json({ error: "FAQ request is too large" }, { status: 413 });
    const body = await req.json();
    if (typeof body?.id !== "string" || !body.id ||
        typeof body.question !== "string" || !body.question.trim() || body.question.length > 500 ||
        typeof body.answer !== "string" || !body.answer.trim() || body.answer.length > 4000 ||
        (body.options !== undefined && !Array.isArray(body.options)) ||
        (Array.isArray(body.options) && body.options.length > 50)) {
      return NextResponse.json({ error: "Invalid FAQ data" }, { status: 400 });
    }
    const existingFaq = await prisma.chatFaq.findUnique({
      where: { id: body.id },
      select: { parentId: true },
    });
    const faq = await prisma.chatFaq.update({
      where: { id: body.id },
      data: {
        question: body.question,
        answer: body.answer,
        options: body.options || [],
        sortOrder: body.sortOrder ?? 0,
        isActive: body.isActive !== false,
      },
    });
    if (existingFaq?.parentId === null && faq.isActive) {
      await saveBotTrainingAnswer(faq.question, faq.answer);
    }
    return NextResponse.json(faq);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const limited = await rateLimit(req, "chat-faq-write", 30, 10 * 60 * 1000);
    if (limited) return limited;
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.chatFaq.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
