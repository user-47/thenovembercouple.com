import { NextResponse } from "next/server";
import { site } from "@/content/site";
import { cleanDraft } from "@/lib/newsletter";
import { SETUP_MESSAGE, audience, draftColumns, mailingAddress, missingTable, toRow } from "@/lib/server/newsletter";
import { db } from "@/lib/server/supabase";

/** Every newsletter (drafts and sent), plus what the composer needs to know. */
export async function GET() {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  const [list, count] = await Promise.all([
    supabase.from("newsletters").select(draftColumns).order("updated_at", { ascending: false }).limit(200),
    audience(supabase, "id", { count: "exact", head: true }),
  ]);
  if (missingTable(list.error)) return NextResponse.json({ error: SETUP_MESSAGE, setup: true }, { status: 503 });
  if (list.error) return NextResponse.json({ error: list.error.message }, { status: 500 });
  return NextResponse.json({
    newsletters: list.data,
    audience: count.count ?? 0,
    testTo: process.env.INQUIRY_TO_EMAIL ?? site.contactEmail,
    mailingAddress: Boolean(mailingAddress()),
  });
}

/** Creates or updates a draft. Sent (or sending) newsletters can't be edited. */
export async function POST(req: Request) {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  const body = await req.json().catch(() => null);
  const draft = cleanDraft(body?.draft);
  if (!draft) return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
  const row = { ...toRow(draft), updated_at: new Date().toISOString() };
  const id = typeof body?.id === "string" ? body.id : null;
  const res = id
    ? await supabase.from("newsletters").update(row).eq("id", id).eq("status", "draft").select("id").maybeSingle()
    : await supabase.from("newsletters").insert(row).select("id").single();
  if (missingTable(res.error)) return NextResponse.json({ error: SETUP_MESSAGE, setup: true }, { status: 503 });
  if (res.error) return NextResponse.json({ error: res.error.message }, { status: 500 });
  if (!res.data) return NextResponse.json({ error: "This newsletter has already been sent, so it can't be changed." }, { status: 409 });
  return NextResponse.json({ id: res.data.id });
}

export async function DELETE(req: Request) {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const { error } = await supabase.from("newsletters").delete().eq("id", id).eq("status", "draft");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
