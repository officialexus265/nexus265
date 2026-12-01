import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET() {
  try {
    let settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.siteSettings.create({
        data: { id: "default" },
      });
    }

    return NextResponse.json(settings);
  } catch (e) {
    console.error(e);
    // Fallback if DB not ready
    return NextResponse.json({
      id: "default",
      siteName: "nexus265",
      tagline: "where ideas connect.",
      logo: null,
      heroImage: null,
      email: "officialnexus265@gmail.com",
      phone: "+265999939040",
      whatsapp: "265999939040",
      social: {},
    });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = await rateLimit(req, "site-settings-write", 20, 10 * 60 * 1000);
    if (limited) return limited;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 128 * 1024) return NextResponse.json({ error: "Settings request is too large" }, { status: 413 });
    const body = await req.json();

    const settings = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        siteName: body.siteName,
        tagline: body.tagline,
        logo: body.logo || null,
        heroImage: body.heroImage || null,
        favicon: body.favicon || null,
        ogImage: body.ogImage || null,
        ogImage: body.ogImage || null,
        email: body.email,
        phone: body.phone,
        whatsapp: body.whatsapp,
        social: body.social || {},
        slides: body.slides || null,
        slideSpeedMs: body.slideSpeedMs ?? 7000,
        agentName: body.agentName || body.agentNameFemale || body.agentNameMale || "Alex",
        agentNameFemale: body.agentNameFemale || "Maya",
        agentNameMale: body.agentNameMale || "Alex",
        agentNameHuman: body.agentNameHuman || "Developer",
        agentGender: body.agentGender === "male" ? "male" : "female",
        agentAvatarMale: body.agentAvatarMale || null,
        agentAvatarFemale: body.agentAvatarFemale || null,
        agentVoiceEnabled: !!body.agentVoiceEnabled,
        allowVisitorAgentPick: body.allowVisitorAgentPick !== false,
      },
      create: {
        id: "default",
        siteName: body.siteName || "nexus265",
        tagline: body.tagline || "where ideas connect.",
        logo: body.logo || null,
        heroImage: body.heroImage || null,
        favicon: body.favicon || null,
        ogImage: body.ogImage || null,
        email: body.email,
        phone: body.phone,
        whatsapp: body.whatsapp,
        social: body.social || {},
        slides: body.slides || null,
        slideSpeedMs: body.slideSpeedMs ?? 7000,
        agentName: body.agentName || body.agentNameFemale || body.agentNameMale || "Alex",
        agentNameFemale: body.agentNameFemale || "Maya",
        agentNameMale: body.agentNameMale || "Alex",
        agentNameHuman: body.agentNameHuman || "Developer",
        agentGender: body.agentGender === "male" ? "male" : "female",
        agentAvatarMale: body.agentAvatarMale || null,
        agentAvatarFemale: body.agentAvatarFemale || null,
        agentVoiceEnabled: !!body.agentVoiceEnabled,
        allowVisitorAgentPick: body.allowVisitorAgentPick !== false,
      },
    });

    return NextResponse.json(settings);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
