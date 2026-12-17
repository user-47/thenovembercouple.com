import { errorResponse } from "@/lib/server/api-error";
import { sendIntro } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Sends the reviewed intro with the media kit attached, and schedules its follow-ups. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return Response.json({ lead: await sendIntro(id) });
  } catch (err) {
    return errorResponse(err, "outreach:send");
  }
}
