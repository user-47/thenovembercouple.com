import { z } from "zod";
import { CATEGORY_IDS } from "@/lib/outreach/schema";
import { errorResponse } from "@/lib/server/api-error";
import { startJob } from "@/lib/server/outreach-jobs";

// Signed-in studio users only (middleware.ts guards /api/admin).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  category: z.enum(CATEGORY_IDS),
  notes: z.string().trim().max(2000).optional(),
});

/**
 * Starts a background job that researches one brand, checks its contact, saves it as a lead and
 * drafts its emails. Returns {jobId}; the studio polls /api/admin/outreach/jobs/<jobId>.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Pick a category." }, { status: 400 });
  try {
    return Response.json({ jobId: await startJob({ kind: "discover", ...parsed.data }, req) });
  } catch (err) {
    return errorResponse(err, "outreach:discover");
  }
}
