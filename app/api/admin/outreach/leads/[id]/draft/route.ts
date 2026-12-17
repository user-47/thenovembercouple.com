import { z } from "zod";
import { draftEmails } from "@/lib/outreach/draft";
import { ndjson } from "@/lib/server/ndjson";
import { getLead, saveDraft } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({ notes: z.string().trim().max(4000).optional() });

/** Writes (or rewrites) the intro and follow-ups for a lead. Streams NDJSON like discover. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "Add ANTHROPIC_API_KEY to the environment to write emails." }, { status: 503 });

  return ndjson(async (send) => {
    const lead = await getLead(id);
    send({ type: "step", text: `Writing to ${lead.name}…` });
    const draft = await draftEmails(lead, parsed.data.notes ?? lead.notes ?? undefined, { signal: req.signal });
    send({ type: "done", lead: await saveDraft(id, draft) });
  }, "outreach:draft");
}
