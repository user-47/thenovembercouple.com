import mediaKit from "@/content/media-kit.json";
import { dailyLimit, startOfUtcDay } from "@/lib/outreach/compose";
import { errorResponse } from "@/lib/server/api-error";
import { listLeads, sentSince, setupStatus } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Every lead with its messages, plus what's set up and how many emails are left today. */
export async function GET() {
  const setup = await setupStatus();
  const statsFilled = (mediaKit.stats as { value: string | null }[]).some((s) => s.value);
  if (!setup.database || !setup.tables) return Response.json({ leads: [], sentToday: 0, dailyLimit: dailyLimit(), setup, statsFilled });
  try {
    const [leads, sentToday] = await Promise.all([listLeads(), sentSince(startOfUtcDay())]);
    return Response.json({ leads, sentToday, dailyLimit: dailyLimit(), setup, statsFilled });
  } catch (err) {
    return errorResponse(err, "outreach:leads");
  }
}
