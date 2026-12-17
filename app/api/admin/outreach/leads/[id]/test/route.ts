import { errorResponse } from "@/lib/server/api-error";
import { sendTest } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Sends the intro to our own inbox (INQUIRY_TO_EMAIL) to check it before it goes to the brand. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await sendTest(id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "outreach:test");
  }
}
