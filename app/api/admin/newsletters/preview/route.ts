import { NextResponse } from "next/server";
import { cleanDraft } from "@/lib/newsletter";
import { TOKEN, renderNewsletter } from "@/lib/server/newsletter";

/** The exact email subscribers will get, for the studio's preview. */
export async function POST(req: Request) {
  const draft = cleanDraft((await req.json().catch(() => null))?.draft);
  if (!draft) return NextResponse.json({ error: "Nothing to preview." }, { status: 400 });
  const { html } = await renderNewsletter(draft);
  return NextResponse.json({ html: html.replaceAll(TOKEN, "preview") });
}
