import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/api-error";
import { processInbox, sendDueFollowUps } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Brand outreach housekeeping. Call every 30 minutes with `Authorization: Bearer $CRON_SECRET`:
 * reads the inbox first (so a brand that just replied gets no follow-up), then sends follow-ups
 * that are due, within the daily limit.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const inbox = await processInbox();
    const followUps = await sendDueFollowUps();
    return NextResponse.json({ inbox, followUps });
  } catch (err) {
    return errorResponse(err, "cron:outreach");
  }
}
