import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { v2 as cloudinary } from "cloudinary";
import { rateLimit } from "@/lib/rate-limit";

const cloudName =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
  process.env.CLOUDINARY_CLOUD_NAME;

cloudinary.config({
  cloud_name: cloudName,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function detectImageType(buffer: Buffer): { mime: string; extension: string } | null {
  if (buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: "image/png", extension: "png" };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  if (buffer.length >= 6 && ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))) {
    return { mime: "image/gif", extension: "gif" };
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP") {
    return { mime: "image/webp", extension: "webp" };
  }
  if (buffer.length >= 6 && buffer[0] === 0x00 && buffer[1] === 0x00 &&
      buffer[2] === 0x01 && buffer[3] === 0x00) {
    return { mime: "image/x-icon", extension: "ico" };
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const limited = await rateLimit(req, "upload", 20, 3600000);
    if (limited) return limited;

    if (!cloudName || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return NextResponse.json({
        error: "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
      }, { status: 503 });
    }

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 4.25 * 1024 * 1024) {
      return NextResponse.json({ error: "Upload request exceeds the 4 MB file limit" }, { status: 413 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size === 0 || file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: "File must be between 1 byte and 4 MB" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) {
      return NextResponse.json({
        error: "Unsupported or invalid image. Upload a valid PNG, JPG, GIF, WebP or ICO file.",
      }, { status: 400 });
    }

    const requestedFolder = formData.get("folder");
    const folder =
      typeof requestedFolder === "string" &&
      /^[a-zA-Z0-9/_-]{1,80}$/.test(requestedFolder) &&
      !requestedFolder.includes("..")
        ? requestedFolder
        : "nexus265";

    const base64 = `data:${detected.mime};base64,${buffer.toString("base64")}`;
    const result = await cloudinary.uploader.upload(base64, {
      folder,
      resource_type: "image",
      transformation: [{ quality: "auto", fetch_format: "auto" }],
    });

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
