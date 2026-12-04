import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/admin/session";

/** Pages and endpoints reachable without a session. Signing out only clears the cookie, so it never needs one. */
const OPEN = new Set(["/admin/login", "/api/admin/login", "/api/admin/logout"]);

/**
 * Guards the private studio: everything under /admin and /api/admin needs a valid
 * session, and every response tells search engines and caches to keep out.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  let res: NextResponse;

  if (OPEN.has(pathname) || (await readSession(req.cookies.get(SESSION_COOKIE)?.value))) {
    res = NextResponse.next();
  } else if (pathname.startsWith("/api/")) {
    res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } else {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    res = NextResponse.redirect(url);
  }

  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"] };
