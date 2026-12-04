import { NextResponse } from "next/server";
import { z } from "zod";
import { cleanDraft } from "@/lib/newsletter";
import { sendBatch } from "@/lib/server/email";
import { TOKEN, renderNewsletter } from "@/lib/server/newsletter";

/** Sends the current draft to one address, marked [Test]. Its unsubscribe link does nothing. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const draft = cleanDraft(body?.draft);
  const to = z.string().trim().email().safeParse(body?.to);
  if (!draft || !to.success) return NextResponse.json({ error: "Enter a valid email address for the test." }, { status: 400 });
  const { html, text } = await renderNewsletter(draft);
  const res = await sendBatch(
    [{ to: to.data, subject: `[Test] ${draft.subject.trim() || "Newsletter"}`, html: html.replaceAll(TOKEN, "test"), text: text.replaceAll(TOKEN, "test") }],
    `nl-test-${crypto.randomUUID()}`,
  );
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });
  return NextResponse.json({ ok: true });
}
