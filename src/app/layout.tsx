import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Providers } from "@/components/Providers";
import { FaviconUpdater } from "@/components/FaviconUpdater";
import { ChatWidget } from "@/components/ChatWidget";
import { PwaRegister } from "@/components/PwaRegister";
import { prisma } from "@/lib/prisma";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  let siteName = "nexus265";
  let tagline = "where ideas connect.";
  let favicon: string | null = null;
  let ogImage: string | null = null;

  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
      select: { siteName: true, tagline: true, favicon: true, ogImage: true },
    });
    if (settings) {
      siteName = settings.siteName || siteName;
      tagline = settings.tagline || tagline;
      favicon = settings.favicon;
      ogImage = settings.ogImage;
    }
  } catch {
    // Metadata falls back to the public Nexus265 defaults if settings are unavailable.
  }

  const metadataBase = new URL(process.env.NEXTAUTH_URL || "https://nexus265.vercel.app");
  const image = ogImage || undefined;

  return {
    metadataBase,
    title: `${siteName} | ${tagline}`,
    description: "Portfolio, marketplace and command center — where ideas connect.",
    keywords: ["portfolio", "websites", "web development", "projects for sale", "hire developer"],
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: siteName,
    },
    icons: {
      icon: favicon || "/favicon.ico",
      shortcut: favicon || "/favicon.ico",
      apple: favicon || "/favicon.ico",
    },
    openGraph: {
      type: "website",
      siteName,
      title: `${siteName} | ${tagline}`,
      description: "Portfolio, marketplace and command center — where ideas connect.",
      images: image ? [{ url: image, width: 1200, height: 630, alt: siteName }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: `${siteName} | ${tagline}`,
      description: "Portfolio, marketplace and command center — where ideas connect.",
      images: image ? [image] : undefined,
    },
  };
}

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#6366f1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>
          <PwaRegister />
          <FaviconUpdater />
          <ChatWidget />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
