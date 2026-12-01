import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forSale = searchParams.get("forSale");
    const publicOnly = searchParams.get("public") === "1";

    const websites = await prisma.website.findMany({
      where: forSale === "1" ? { isForSale: true } : undefined,
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    });

    if (publicOnly) {
      const publicData = websites.map(({ privateNotes, ...publicFields }) => {
        void privateNotes;
        return publicFields;
      });
      return NextResponse.json(publicData);
    }

    // Private notes only if authenticated
    const session = await getAdminSession();
    if (!session) {
      const publicData = websites.map(({ privateNotes, ...publicFields }) => {
        void privateNotes;
        return publicFields;
      });
      return NextResponse.json(publicData);
    }

    return NextResponse.json(websites, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const limited = await rateLimit(req, "website-write", 30, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 128 * 1024) return NextResponse.json({ error: "Project request is too large" }, { status: 413 });

    const body = await req.json();
    const website = await prisma.website.create({
      data: {
        title: body.title,
        description: body.description,
        longDescription: body.longDescription || null,
        thumbnail: body.thumbnail,
        galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages.filter((url: unknown) => typeof url === "string") : [],
        liveUrl: body.liveUrl,
        demoUrl: body.demoUrl || null,
        isForSale: !!body.isForSale,
        oldPrice: body.oldPrice ?? null,
        newPrice: body.newPrice ?? null,
        tags: body.tags || [],
        privateNotes: body.privateNotes || null,
        featured: !!body.featured,
      },
    });

    return NextResponse.json(website, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create" }, { status: 500 });
  }
}
