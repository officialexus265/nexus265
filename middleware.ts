import { NextRequest, NextResponse } from "next/server";

const NOT_FOUND = () =>
  new NextResponse("Not Found", {
    status: 404,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const accessCode = process.env.ADMIN_ACCESS_CODE;

  // Never expose the conventional login URL.
  if (pathname === "/login" || pathname === "/login/") {
    return NOT_FOUND();
  }

  // The code is a private entry-point, not a replacement for account
  // authentication. The normal email/password login still protects admin.
  if (
    accessCode &&
    accessCode.length >= 8 &&
    /^[A-Za-z0-9_-]+$/.test(accessCode) &&
    pathname === `/${accessCode}`
  ) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/login";
    destination.search = "";
    return NextResponse.rewrite(destination, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/:code"],
};
