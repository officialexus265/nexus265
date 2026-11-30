import { prisma } from "@/lib/prisma";

function normalizeQuestion(value: string) {
  return value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export async function saveBotTrainingAnswer(question: string, answer: string) {
  return prisma.$transaction(async (tx) => {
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
      select: { id: true, title: true },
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

    const welcomeOptions = await tx.botOption.findMany({
      where: { nodeId: welcome.id },
      select: { id: true, label: true },
    });
    const option = welcomeOptions.find((item) => normalizeQuestion(item.label) === normalized);
    if (option) {
      await tx.botOption.update({
        where: { id: option.id },
        data: { label: question, action: "next", nextNodeId: node.id },
      });
    } else {
      await tx.botOption.create({
        data: {
          nodeId: welcome.id,
          label: question,
          action: "next",
          nextNodeId: node.id,
          sortOrder: welcomeOptions.length,
        },
      });
    }

    return { nodeId: node.id, updated: !!existing };
  });
}
