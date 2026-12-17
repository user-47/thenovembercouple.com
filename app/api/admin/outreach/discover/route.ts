import { z } from "zod";
import { researchBrand } from "@/lib/outreach/research";
import { CATEGORY_IDS } from "@/lib/outreach/schema";
import { ndjson } from "@/lib/server/ndjson";
import { insertLead, knownDomains, OutreachError, tablesReady, verifyFor } from "@/lib/server/outreach";

// Signed-in studio users only (middleware.ts guards /api/admin).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({
  category: z.enum(CATEGORY_IDS),
  notes: z.string().trim().max(2000).optional(),
});

/**
 * Researches one brand, checks its contact and saves it as a lead. Streams NDJSON:
 *   {"type":"step","text":"Searching: …"} … {"type":"done","lead":{…}}  or  {"type":"error","message":"…"}
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Pick a category." }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "Add ANTHROPIC_API_KEY to the environment (in Netlify and .env.local) to find brands." }, { status: 503 });

  if (!(await tablesReady())) return Response.json({ error: "Run supabase/outreach.sql in the Supabase SQL editor first." }, { status: 503 });

  return ndjson(async (send) => {
    const exclude = await knownDomains();
    send({ type: "step", text: "Looking for a brand that fits…" });
    const finding = await researchBrand({ ...parsed.data, exclude }, { signal: req.signal, onStep: (text) => send({ type: "step", text }) });
    send({ type: "step", text: `Checking the contact for ${finding.name}…` });
    const verification = await verifyFor(finding.contactEmail, finding.contactSourceUrl);
    const lead = await insertLead(finding, parsed.data.category, verification);
    if (!lead) throw new OutreachError(`${finding.name} is already in your list. Try again for a different brand.`);
    send({ type: "done", lead: { ...lead, messages: [] } });
  }, "outreach:discover");
}
