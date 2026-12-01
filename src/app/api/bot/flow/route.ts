import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

import { isSafeNavigationUrl } from "@/lib/safe-url";

function isSafeNavigationUrl(value: string): boolean {
  if (value.length > 2048 || value.trim() !== value || /[\\\u0000-\u001f]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") && !value.includes("\\")) {
    return true;
  }
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

const DEFAULT_WELCOME =
  "Hi! Welcome to nexus265. How can I help you today? Pick an option below, or type your question.";

async function ensureWelcome() {
  const existing = await prisma.botNode.findFirst({ where: { isWelcome: true } });
  if (existing) return existing;
  return prisma.botNode.create({
    data: {
      kind: "welcome",
      title: "Welcome",
      body: DEFAULT_WELCOME,
      isWelcome: true,
      positionX: 250,
      positionY: 50,
    },
  });
}

/** Public + admin: this is a full flow graph */
export async function GET() {
  try {
    await ensureWelcome();
    const nodes = await prisma.botNode.findMany({
      include: { options: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ nodes }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.error("[bot/flow GET]", e);
    return NextResponse.json({
      nodes: [
        {
          id: "local-welcome",
          kind: "welcome",
          title: "Welcome",
          body: DEFAULT_WELCOME,
          isWelcome: true,
          positionX: 250,
          positionY: 50,
          options: [
            {
              id: "o1",
              label: "Talk to a human agent",
              action: "human",
              sortOrder: 0,
              nextNodeId: null,
              url: null,
            },
          ],
        },
      ],
    });
  }
}

/** Save full graph (admin) */
export async function PUT(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = await rateLimit(req, "bot-flow-save", 20, 10 * 60 * 1000);
    if (limited) return limited;

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 512 * 1024) {
      return NextResponse.json({ error: "Flow payload is too large" }, { status: 413 });
    }

    const body = await req.json();
    const nodes = body?.nodes;
    if (!Array.isArray(nodes) || nodes.length === 0 || nodes.length > 200) {
      return NextResponse.json({ error: "Flow must contain between 1 and 200 nodes" }, { status: 400 });
    }

    const seenNodeIds = new Set<string>();
    for (const node of nodes) {
      if (!node || typeof node !== "object" ||
          typeof node.id !== "string" || !node.id.trim() || node.id.length > 128 ||
          typeof node.title !== "string" || node.title.length > 200 ||
          typeof node.body !== "string" || node.body.length > 4000 ||
          !Number.isFinite(node.positionX) || !Number.isFinite(node.positionY) ||
          !Array.isArray(node.options) || node.options.length > 50) {
        return NextResponse.json({ error: "Invalid flow node" }, { status: 400 });
      }
      if (seenNodeIds.has(node.id)) {
        return NextResponse.json({ error: "Duplicate flow node ID" }, { status: 400 });
      }
      seenNodeIds.add(node.id);

      for (const option of node.options) {
        if (!option || typeof option !== "object" ||
            typeof option.label !== "string" || !option.label.trim() || option.label.length > 200 ||
            (option.id !== undefined && (typeof option.id !== "string" || option.id.length > 128)) ||
            (option.url !== undefined && option.url !== null &&
              (typeof option.url !== "string" || !isSafeNavigationUrl(option.url))) ||
            (option.nextNodeId !== undefined && option.nextNodeId !== null &&
              (typeof option.nextNodeId !== "string" || option.nextNodeId.length > 128)) ||
            (option.sortOrder !== undefined && !Number.isFinite(option.sortOrder))) {
          return NextResponse.json({ error: "Invalid flow option" }, { status: 400 });
        }
      }
    }

    // Ensure at least one welcome node exists in the payload.
    const hasWelcome = nodes.some((n) => n.isWelcome === true);
    if (!hasWelcome) {
      const existingWelcome = await prisma.botNode.findFirst({
        where: { isWelcome: true },
      });
      if (existingWelcome) {
        nodes.unshift({
          id: existingWelcome.id,
          title: existingWelcome.title,
          body: existingWelcome.body,
          isWelcome: true,
          positionX: existingWelcome.positionX,
          positionY: existingWelcome.positionY,
          options: [],
        });
      }
    }

    const keepIds: string[] = [];
    for (const n of nodes) {
      keepIds.push(n.id);
      await prisma.botNode.upsert({
        where: { id: n.id },
        create: {
          id: n.id,
          title: n.title || "Message",
          body: n.body || "",
          kind: n.isWelcome ? "welcome" : n.kind || "message",
          isWelcome: !!n.isWelcome,
          positionX: n.positionX ?? 0,
          positionY: n.positionY ?? 0,
        },
        update: {
          title: n.title || "Message",
          body: n.body || "",
          positionX: n.positionX ?? 0,
          positionY: n.positionY ?? 0,
          isWelcome: n.isWelcome ? true : undefined,
        },
      });
    }

    const validNodeIds = new Set(keepIds);
    const all = await prisma.botNode.findMany();
    for (const existing of all) {
      if (!keepIds.includes(existing.id) && !existing.isWelcome) {
        await prisma.botOption.updateMany({
          where: { nextNodeId: existing.id },
          data: { nextNodeId: null },
        });
        await prisma.botOption.deleteMany({ where: { nodeId: existing.id } });
        await prisma.botNode.delete({ where: { id: existing.id } });
      }
    }

    for (const n of nodes) {
      await prisma.botOption.deleteMany({ where: { nodeId: n.id } });
      let order = 0;
      for (const o of n.options) {
        const safeNext =
          o.nextNodeId && validNodeIds.has(o.nextNodeId) ? o.nextNodeId : null;
        let action = (o.action || "next").toLowerCase();
        if (action !== "url" && action !== "human" && action !== "next_url") action = "next";

        await prisma.botOption.create({
          data: {
            id:
              o.id && !o.id.startsWith("tmp-") && !o.id.startsWith("local-")
                ? o.id
                : undefined,
            nodeId: n.id,
            label: o.label.trim(),
            action,
            nextNodeId: safeNext,
            url: o.url?.trim() || null,
            sortOrder: typeof o.sortOrder === "number" ? o.sortOrder : order++,
          },
        });
      }
    }

    const result = await prisma.botNode.findMany({
      include: { options: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ nodes: result }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    console.error("[bot/flow PUT] Failed to save flow:", e);
    return NextResponse.json(
      { error: "Failed to save flow" },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
