import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/admin/session";

/** Clears the session and lands on the sign-in page, whether or not the session was still valid. */
export async function POST(req: Request) {
  const res = NextResponse.redirect(new URL("/admin/login?signedout=1", req.url), 303);
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
