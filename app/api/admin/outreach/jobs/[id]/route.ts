import { errorResponse } from "@/lib/server/api-error";
import { jobView } from "@/lib/server/outreach-jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Progress of a research or drafting job: {status, steps, error, lead}. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "That job doesn't exist." }, { status: 404 });
  try {
    return Response.json(await jobView(id), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return errorResponse(err, "outreach:job");
  }
}
