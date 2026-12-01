import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET() {
  try {
    let langs = await prisma.botLanguage.findMany({ orderBy: { name: "asc" } });
    if (langs.length === 0) {
      await prisma.botLanguage.create({
        data: { code: "en", name: "English", isActive: true, isDefault: true },
      });
      langs = await prisma.botLanguage.findMany();
    }
    return NextResponse.json(langs, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" },
    });
  } catch {
    return NextResponse.json([
      { id: "en", code: "en", name: "English", isActive: true, isDefault: true },
    ]);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = await rateLimit(req, "bot-language-create", 10, 60 * 60 * 1000);
    if (limited) return limited;

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 8 * 1024) {
      return NextResponse.json({ error: "Request is too large" }, { status: 413 });
    }

    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code.trim().toLowerCase() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/.test(code) || !name || name.length > 80) {
      return NextResponse.json({ error: "A valid language code and name are required" }, { status: 400 });
    }
    if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
      return NextResponse.json({ error: "isActive must be a boolean" }, { status: 400 });
    }

    const lang = await prisma.botLanguage.create({
      data: {
        code,
        name,
        isActive: body.isActive === true,
        isDefault: false,
      },
    });
    return NextResponse.json(lang, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    console.error("[bot/languages POST]", e);
    return NextResponse.json({ error: "Unable to create language (code may already exist)" }, { status: 400 });
  }
}
