import "server-only";
import { runJob } from "@/lib/outreach/job";
import { readBrandFiles } from "@/lib/outreach/prompt";
import { createJob, getJob, getLead, JOB_MAX_MS, JOB_START_MS, jobsReady, OutreachError, updateJob, type JobInput } from "@/lib/outreach/store";
import type { LeadWithMessages } from "@/lib/outreach/schema";

/** A job as the studio asks for it; the route adds the brand files. */
type JobRequest = JobInput extends infer T ? (T extends JobInput ? Omit<T, "files"> : never) : never;

/** The Netlify background function that works outreach jobs (netlify/functions/outreach-job-background.mts). */
export const JOB_FUNCTION_PATH = "/.netlify/functions/outreach-job-background";

/** The site's own origin, as the browser reached it, so the call to the background function isn't redirected. */
function originOf(req: Request): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host) return `${req.headers.get("x-forwarded-proto")?.split(",")[0] ?? "https"}://${host.split(",")[0].trim()}`;
  return new URL(req.url).origin;
}

/**
 * Saves a job and starts it. On Netlify it runs in a background function (up to 15 minutes); in
 * local development, where there are no Netlify functions, it runs in this server process.
 */
export async function startJob(input: JobRequest, req: Request): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) throw new OutreachError("Add ANTHROPIC_API_KEY to the environment (in Netlify and .env.local) first.", 503);
  if (!(await jobsReady())) throw new OutreachError("Run supabase/outreach.sql in the Supabase SQL editor again: it adds the outreach_jobs table.", 503);

  const id = await createJob({ ...input, files: readBrandFiles() });

  if (process.env.NODE_ENV === "development") {
    void runJob(id);
    return id;
  }

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    await updateJob(id, { status: "failed", error: "CRON_SECRET isn't set." });
    throw new OutreachError("Set CRON_SECRET in Netlify: it also protects the background job that does the research.", 503);
  }
  const res = await fetch(`${originOf(req)}${JOB_FUNCTION_PATH}`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ id }),
    redirect: "manual",
  }).catch((err: Error) => ({ status: 0, statusText: err.message }) as const);
  if (res.status !== 202) {
    const why = `The background function didn't start (${res.status || res.statusText}).`;
    await updateJob(id, { status: "failed", error: why });
    throw new OutreachError(`${why} Check that the latest deploy finished, then try again.`, 502);
  }
  return id;
}

export interface JobView {
  status: "queued" | "running" | "done" | "failed";
  steps: string[];
  error: string | null;
  lead: LeadWithMessages | null;
}

/** A job's progress for the studio. Jobs that have gone quiet too long are reported as failed. */
export async function jobView(id: string): Promise<JobView> {
  const job = await getJob(id);
  let { status, error } = job;
  const age = Date.now() - new Date(job.created_at).getTime();
  if (status === "queued" && age > JOB_START_MS) {
    status = "failed";
    error = "The background job never started. Try again.";
  } else if (status === "running" && age > JOB_MAX_MS) {
    status = "failed";
    error = "The background job stopped without finishing. Try again.";
  }
  if (status !== job.status) await updateJob(id, { status, error });
  const lead = job.lead_id && (status === "done" || status === "failed") ? await getLead(job.lead_id).catch(() => null) : null;
  return { status, steps: job.steps ?? [], error, lead };
}
