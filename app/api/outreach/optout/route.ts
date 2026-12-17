import { optOut } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The opt-out link in every brand outreach email (CASL). Opening the link shows a confirm button
 * rather than opting out straight away, because mail scanners open links on their own; mail
 * apps' one-click unsubscribe (RFC 8058) POSTs here and takes effect immediately.
 */
const page = (title: string, body: string) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · The November Couple</title></head><body style="margin:0;background:#F3EDE3;color:#211A16;font-family:system-ui,sans-serif"><main style="max-width:480px;margin:12vh auto;padding:32px;background:#F9F6F0;border-radius:16px;line-height:1.55"><h1 style="font-size:1.5rem;margin:0 0 12px">${title}</h1>${body}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } },
  );

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return page(
    "Stop emails from us?",
    `<p>We'll stop emailing this address about partnerships, and won't contact it again.</p><form method="post" action="?t=${encodeURIComponent(t)}"><button type="submit" style="margin-top:8px;padding:12px 20px;border:0;border-radius:999px;background:#211A16;color:#fff;font-size:1rem;cursor:pointer">Yes, opt me out</button></form>`,
  );
}

export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const email = await optOut(t).catch((err) => {
    console.error("[optout]", err);
    return null;
  });
  const oneClick = (req.headers.get("content-type") ?? "").includes("form") && (await req.text().catch(() => "")).includes("List-Unsubscribe=One-Click");
  if (oneClick) return Response.json({ ok: email !== null }, { status: email !== null ? 200 : 400 });
  if (email === null) return page("That link didn't work", "<p>It may be incomplete. Reply to our email with “no thanks” and we'll take you off our list.</p>");
  return page("You're opted out", `<p>${email ? `<strong>${esc(email)}</strong> won't` : "You won't"} hear from us again about partnerships. Sorry for the bother, and thank you.</p><p style="color:#5C4E43">Olumide &amp; Tosin, The November Couple</p>`);
}
