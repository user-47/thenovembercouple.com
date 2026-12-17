import { z } from "zod";
import { errorResponse } from "@/lib/server/api-error";
import { getLead } from "@/lib/server/outreach";
import { startJob } from "@/lib/server/outreach-jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ notes: z.string().trim().max(4000).optional() });

/** Starts a background job that writes (or rewrites) the intro and follow-ups for a lead. Returns {jobId}. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    await getLead(id);
    return Response.json({ jobId: await startJob({ kind: "draft", leadId: id, notes: parsed.data.notes }, req) });
  } catch (err) {
    return errorResponse(err, "outreach:draft");
  }
}
