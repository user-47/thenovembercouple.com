import { NextResponse } from "next/server";
import { site } from "@/content/site";
import { draftProblems } from "@/lib/newsletter";
import { sendBatch } from "@/lib/server/email";
import { SETUP_MESSAGE, TOKEN, audience, missingTable, renderNewsletter, toDraft, unsubscribeUrl, type NewsletterRow } from "@/lib/server/newsletter";
import { db } from "@/lib/server/supabase";

const BATCH = 100; // Resend's batch limit

/**
 * Sends the next batch of a newsletter. The studio calls this repeatedly until `done`, so
 * each request stays well inside the host's time limit and an interrupted send can resume
 * from where it stopped (the cursor is the last subscriber id sent).
 */
export async function POST(req: Request) {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  const id = (await req.json().catch(() => null))?.id;
  if (typeof id !== "string") return NextResponse.json({ error: "Missing id." }, { status: 400 });
  if (!site.mailingAddress.trim()) {
    return NextResponse.json({ error: "Add a mailing address in content/site.ts first. Canada's anti-spam law requires one in every newsletter." }, { status: 400 });
  }

  const { data, error } = await supabase.from("newsletters").select("*").eq("id", id).maybeSingle();
  if (missingTable(error)) return NextResponse.json({ error: SETUP_MESSAGE }, { status: 503 });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Newsletter not found." }, { status: 404 });
  const n = data as NewsletterRow & { cursor: string | null };
  if (n.status === "sent") return NextResponse.json({ done: true, sent: n.sent_count });
  const draft = toDraft(n);
  const problems = draftProblems(draft);
  if (problems.length) return NextResponse.json({ error: problems.join(" ") }, { status: 400 });

  let q = audience(supabase, "id, email, unsubscribe_token").order("id").limit(BATCH);
  if (n.cursor) q = q.gt("id", n.cursor);
  const batch = await q;
  if (batch.error) return NextResponse.json({ error: batch.error.message }, { status: 500 });
  const rows = (batch.data ?? []) as unknown as { id: string; email: string; unsubscribe_token: string }[];

  if (rows.length) {
    const { html, text } = await renderNewsletter(draft);
    const res = await sendBatch(
      rows.map((r) => {
        const unsub = unsubscribeUrl(r.unsubscribe_token);
        return {
          to: r.email,
          subject: draft.subject.trim(),
          html: html.replaceAll(TOKEN, r.unsubscribe_token),
          text: text.replaceAll(TOKEN, r.unsubscribe_token),
          headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        };
      }),
      `nl-${n.id}-${rows[0].id}`,
    );
    if (!res.ok) return NextResponse.json({ error: `Sending stopped: ${res.error} Nobody in this batch was emailed, so you can resume safely.` }, { status: 502 });
  }

  const done = rows.length < BATCH;
  const sent = n.sent_count + rows.length;
  const now = new Date().toISOString();
  await supabase
    .from("newsletters")
    .update({ status: done ? "sent" : "sending", cursor: rows.at(-1)?.id ?? n.cursor, sent_count: sent, updated_at: now, ...(done ? { sent_at: now } : {}) })
    .eq("id", n.id);
  return NextResponse.json({ done, sent });
}
