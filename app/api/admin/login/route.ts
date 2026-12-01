import { NextResponse } from "next/server";
import { hasAdminUsers, verifyPassword } from "@/lib/admin/passwords";
import { SESSION_COOKIE, SESSION_TTL, createSession, sessionSecret } from "@/lib/admin/session";

export const runtime = "nodejs";

// Best-effort brute-force brake (per server instance): 5 failures per IP per 15 minutes.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { n: number; since: number }>();

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("//") ? s : "/admin";
};

function back(req: Request, error: string, next: string) {
  const url = new URL("/admin/login", req.url);
  url.searchParams.set("error", error);
  if (next !== "/admin") url.searchParams.set("next", next);
  return NextResponse.redirect(url, 303);
}

export async function POST(req: Request) {
  const form = await req.formData();
  const next = safeNext(form.get("next"));
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  if (!sessionSecret() || !hasAdminUsers()) return back(req, "setup", next);

  const record = fails.get(ip);
  if (record && Date.now() - record.since < WINDOW_MS && record.n >= MAX_FAILS) return back(req, "locked", next);

  const name = String(form.get("username") ?? "").trim().toLowerCase();
  const ok = await verifyPassword(name, String(form.get("password") ?? ""));
  if (!ok) {
    const r = record && Date.now() - record.since < WINDOW_MS ? record : { n: 0, since: Date.now() };
    fails.set(ip, { n: r.n + 1, since: r.since });
    await new Promise((resolve) => setTimeout(resolve, 600));
    return back(req, "invalid", next);
  }

  fails.delete(ip);
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(SESSION_COOKIE, await createSession(name), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
  return res;
}
