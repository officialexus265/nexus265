import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimit(req, "contact", 5, 600000);
    if (limited) return limited;

    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024) {
      return NextResponse.json({ error: "Contact request is too large" }, { status: 413 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email and message are required" }, { status: 400 });
    }
    if (name.length > 100 || email.length > 254 || subject.length > 200 || message.length > 5000) {
      return NextResponse.json({ error: "One or more fields exceed the allowed length" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
    }

    let to = process.env.CONTACT_TO_EMAIL || "officialnexus265@gmail.com";
    try {
      const settings = await prisma.siteSettings.findUnique({ where: { id: "default" } });
      if (settings?.email) to = settings.email;
    } catch {
      // Use the environment/default destination if settings are unavailable.
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || "587");
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || process.env.MAIL_FROM || user || "noreply@nexus265.com";

    if (!host || !user || !pass) {
      console.error("SMTP not configured (SMTP_HOST, SMTP_USER, SMTP_PASS)");
      return NextResponse.json({ error: "Email service not configured" }, { status: 503 });
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject || "(none)");
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br/>");

    await transporter.sendMail({
      from,
      to,
      replyTo: email,
      subject: (subject || `Message from ${name}`).replace(/[\r\n]/g, " ").slice(0, 200),
      text: `From: ${name} <${email}>\n\n${message}`,
      html: `
        <div style="font-family:sans-serif;line-height:1.6">
          <p><strong>From:</strong> ${safeName} &lt;${safeEmail}&gt;</p>
          <p><strong>Subject:</strong> ${safeSubject}</p>
          <hr/>
          <p>${safeMessage}</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true, method: "smtp" }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("SMTP error:", error);
    return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
  }
}
