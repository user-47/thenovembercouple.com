import { runJob } from "../../lib/outreach/job";

/**
 * Netlify background function (the -background suffix): it may run for up to 15 minutes, and the
 * caller gets 202 straight away. Brand research and email drafting take a few minutes, longer than
 * the 60 seconds Netlify gives a normal request. Started by lib/server/outreach-jobs.ts with the
 * id of a job row, and guarded by CRON_SECRET.
 */
const handler = async (req: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof body?.id === "string" && /^[0-9a-f-]{36}$/i.test(body.id)) await runJob(body.id);
  return new Response(null, { status: 202 });
};

export default handler;
