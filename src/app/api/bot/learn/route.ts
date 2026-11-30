import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

function normalizeQuestion(value: string) {
  return value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const answer = typeof body.answer === "string" ? body.answer.trim() : "";
    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
    }
    if (question.length > 500 || answer.length > 4000) {
      return NextResponse.json({ error: "Question or answer is too long" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      let welcome = await tx.botNode.findFirst({ where: { isWelcome: true } });
      if (!welcome) {
        welcome = await tx.botNode.create({
          data: {
            kind: "welcome",
            title: "Welcome",
            body: "Hi! Welcome to nexus265. How can I help you today? Pick an option below, or type your question.",
            isWelcome: true,
            positionX: 250,
            positionY: 50,
          },
        });
      }

      const normalized = normalizeQuestion(question);
      const existingNodes = await tx.botNode.findMany({
        where: { isWelcome: false },
        select: { id: true, title: true, positionX: true, positionY: true },
      });
      const existing = existingNodes.find((node) => normalizeQuestion(node.title) === normalized);

      const node = existing
        ? await tx.botNode.update({
            where: { id: existing.id },
            data: { title: question, body: answer },
          })
        : await tx.botNode.create({
            data: {
              kind: "message",
              title: question,
              body: answer,
              positionX: welcome.positionX + 340,
              positionY: welcome.positionY + 220 + existingNodes.length * 35,
            },
          });

      const option = await tx.botOption.findFirst({
        where: { nodeId: welcome.id, label: question },
      });
      if (option) {
        await tx.botOption.update({
          where: { id: option.id },
          data: { action: "next", nextNodeId: node.id },
        });
      } else {
        await tx.botOption.create({
          data: {
            nodeId: welcome.id,
            label: question,
            action: "next",
            nextNodeId: node.id,
            sortOrder: (await tx.botOption.count({ where: { nodeId: welcome.id } })),
          },
        });
      }

      return { nodeId: node.id, updated: !!existing };
    });

    return NextResponse.json({ ok: true, ...result }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[bot/learn POST]", error);
    return NextResponse.json({ error: "Unable to save bot training answer" }, { status: 500 });
  }
}
