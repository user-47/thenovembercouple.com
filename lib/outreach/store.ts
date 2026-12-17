import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { domainOf, normEmail, type BrandFinding, type CategoryId, type Draft, type Lead, type LeadWithMessages, type MessageKind } from "./schema";
import { verifyContact, type Verification } from "./verify";

/**
 * Lead storage and background jobs for brand outreach. Server code only, but deliberately not
 * marked "server-only": the Netlify background function (netlify/functions/) imports it, and
 * that bundle runs outside Next. Never import it from a client component.
 */

export class OutreachError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

let client: SupabaseClient | null = null;

export function storeDb(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

function sb(): SupabaseClient {
  const s = storeDb();
  if (!s) throw new OutreachError("The database isn't set up (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).", 503);
  return s;
}

const now = () => new Date().toISOString();
const ORDER: MessageKind[] = ["intro", "followup1", "followup2"];

// ---------------------------------------------------------------- leads

export async function getLead(id: string): Promise<LeadWithMessages> {
  const { data, error } = await sb().from("brand_leads").select("*, messages:outreach_messages(*)").eq("id", id).maybeSingle();
  if (error) throw new OutreachError(`Couldn't load the lead: ${error.message}`, 500);
  if (!data) throw new OutreachError("That lead doesn't exist.", 404);
  const lead = data as LeadWithMessages;
  return { ...lead, messages: [...lead.messages].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)) };
}

export async function knownDomains(): Promise<string[]> {
  const { data, error } = await sb().from("brand_leads").select("domain");
  if (error) throw new OutreachError(`Couldn't load leads: ${error.message}`, 500);
  return (data ?? []).map((r) => r.domain as string);
}

export async function isOptedOut(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  const { data } = await sb().from("outreach_optouts").select("email").eq("email", normEmail(email)).maybeSingle();
  return Boolean(data);
}

export async function verifyFor(email: string | null | undefined, sourceUrl: string | null | undefined): Promise<Verification> {
  return verifyContact({ email: email ?? "", sourceUrl: sourceUrl ?? "", optedOut: await isOptedOut(email) });
}

/** Saves a researched brand. Returns null when that domain is already in the pipeline. */
export async function insertLead(f: BrandFinding, category: CategoryId, v: Verification): Promise<Lead | null> {
  const domain = domainOf(f.website);
  if (!domain) throw new OutreachError(`The research returned a website that isn't valid: ${f.website}`);
  const email = f.contactEmail.trim() ? normEmail(f.contactEmail) : null;
  const { data, error } = await sb()
    .from("brand_leads")
    .insert({
      name: f.name.trim(),
      domain,
      website: f.website.trim(),
      category,
      why_fit: f.whyFit.trim(),
      hook: f.hook.trim(),
      pitch_service: f.pitchService.trim(),
      contact_email: email,
      contact_name: f.contactName.trim() || null,
      contact_role: f.contactRole.trim() || null,
      contact_source_url: f.contactSourceUrl.trim() || null,
      contact_verified: v.verified,
      verify_note: v.note,
    })
    .select("*")
    .maybeSingle();
  if (error?.code === "23505") return null;
  if (error) throw new OutreachError(`Couldn't save the lead: ${error.message}`, 500);
  return data as Lead;
}

/** Saves a fresh draft. Messages already sent (or on their way) are left alone. */
export async function saveDraft(leadId: string, d: Draft): Promise<LeadWithMessages> {
  const lead = await getLead(leadId);
  const intro = lead.messages.find((m) => m.kind === "intro");
  if (intro && intro.status !== "draft" && intro.status !== "failed") throw new OutreachError("The intro has already been sent; drafts can't be replaced now.");
  const rows = [
    { lead_id: leadId, kind: "intro", subject: d.intro.subject.trim(), body: d.intro.body.trim() },
    { lead_id: leadId, kind: "followup1", subject: "", body: d.followup1.body.trim() },
    { lead_id: leadId, kind: "followup2", subject: "", body: d.followup2.body.trim() },
  ].map((r) => ({ ...r, status: "draft", send_after: null, error: null, updated_at: now() }));
  const { error } = await sb().from("outreach_messages").upsert(rows, { onConflict: "lead_id,kind" });
  if (error) throw new OutreachError(`Couldn't save the draft: ${error.message}`, 500);
  if (lead.status === "suggested") await sb().from("brand_leads").update({ status: "ready", updated_at: now() }).eq("id", leadId);
  return getLead(leadId);
}

// ---------------------------------------------------------------- background jobs

/**
 * Research and drafting take minutes, longer than Netlify lets a normal request run (60 s), so
 * they run as jobs: a row here, worked by a background function, polled by the studio.
 */
export type JobKind = "discover" | "draft";
export type JobStatus = "queued" | "running" | "done" | "failed";
export type JobInput =
  | { kind: "discover"; category: CategoryId; notes?: string; files?: Record<string, string> }
  | { kind: "draft"; leadId: string; notes?: string; files?: Record<string, string> };

export interface Job {
  id: string;
  kind: JobKind;
  input: JobInput;
  status: JobStatus;
  steps: string[];
  lead_id: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

/** Runs longer than this are treated as dead (Netlify stops background functions at 15 minutes). */
export const JOB_MAX_MS = 16 * 60_000;
/** A job still queued after this never reached the background function. */
export const JOB_START_MS = 3 * 60_000;

export async function jobsReady(): Promise<boolean> {
  const s = storeDb();
  if (!s) return false;
  const { error } = await s.from("outreach_jobs").select("id").limit(1);
  return !error;
}

export async function createJob(input: JobInput): Promise<string> {
  const { data, error } = await sb().from("outreach_jobs").insert({ kind: input.kind, input }).select("id").single();
  if (error) throw new OutreachError(`Couldn't start the job: ${error.message}`, 500);
  return data.id as string;
}

export async function getJob(id: string): Promise<Job> {
  const { data, error } = await sb().from("outreach_jobs").select("*").eq("id", id).maybeSingle();
  if (error) throw new OutreachError(`Couldn't load the job: ${error.message}`, 500);
  if (!data) throw new OutreachError("That job doesn't exist.", 404);
  return data as Job;
}

/** Marks a queued job running. Returns null if it was already taken (so a retry doesn't run it twice). */
export async function claimJob(id: string): Promise<Job | null> {
  const { data, error } = await sb().from("outreach_jobs").update({ status: "running", updated_at: now() }).eq("id", id).eq("status", "queued").select("*").maybeSingle();
  if (error) throw new OutreachError(`Couldn't claim the job: ${error.message}`, 500);
  return (data as Job | null) ?? null;
}

export async function updateJob(id: string, patch: Partial<Pick<Job, "status" | "steps" | "lead_id" | "error">>): Promise<void> {
  // The job's input carries the brand files; drop them once it has finished to keep the table small.
  const done = patch.status === "done" || patch.status === "failed";
  const { error } = await sb()
    .from("outreach_jobs")
    .update({ ...patch, ...(done ? { input: {} } : {}), updated_at: now() })
    .eq("id", id);
  if (error) console.error("[outreach:job] update failed", error.message);
}
