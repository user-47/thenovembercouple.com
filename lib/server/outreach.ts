import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MEDIA_KIT_FILENAME, renderMediaKit } from "@/lib/media-kit/pdf";
import { composeEmail, dailyLimit, followUpDue, followUpSubject, startOfUtcDay } from "@/lib/outreach/compose";
import { buildKnown, matchIncoming } from "@/lib/outreach/replies";
import { domainOf, normEmail, type BrandFinding, type CategoryId, type Draft, type Lead, type LeadWithMessages, type MessageKind, type OutreachMessage } from "@/lib/outreach/schema";
import { verifyContact, type Verification } from "@/lib/outreach/verify";
import { contactEmail } from "./contact";
import { siteUrl } from "./email";
import { mailingAddress } from "./newsletter";
import { db } from "./supabase";
import { mailboxConfigured, outreachAddress, scanInbox, sendMail } from "./zoho";

/** Database and sending logic for brand outreach. Every function here is server-only. */

export class OutreachError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

function sb(): SupabaseClient {
  const s = db();
  if (!s) throw new OutreachError("The database isn't set up (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).", 503);
  return s;
}

const now = () => new Date().toISOString();
const optoutUrl = (token: string) => `${siteUrl()}/api/outreach/optout?t=${token}`;

// ---------------------------------------------------------------- reading

export async function listLeads(): Promise<LeadWithMessages[]> {
  const { data, error } = await sb().from("brand_leads").select("*, messages:outreach_messages(*)").order("created_at", { ascending: false }).limit(500);
  if (error) throw new OutreachError(`Couldn't load leads: ${error.message}`, 500);
  const order: MessageKind[] = ["intro", "followup1", "followup2"];
  return (data as LeadWithMessages[]).map((l) => ({ ...l, messages: [...l.messages].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)) }));
}

export async function getLead(id: string): Promise<LeadWithMessages> {
  const { data, error } = await sb().from("brand_leads").select("*, messages:outreach_messages(*)").eq("id", id).maybeSingle();
  if (error) throw new OutreachError(`Couldn't load the lead: ${error.message}`, 500);
  if (!data) throw new OutreachError("That lead doesn't exist.", 404);
  return data as LeadWithMessages;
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

export async function sentSince(since: Date): Promise<number> {
  const { count, error } = await sb().from("outreach_messages").select("id", { count: "exact", head: true }).eq("status", "sent").gte("sent_at", since.toISOString());
  if (error) throw new OutreachError(`Couldn't count today's sends: ${error.message}`, 500);
  return count ?? 0;
}

/** False until supabase/outreach.sql has been run. */
export async function tablesReady(): Promise<boolean> {
  const s = db();
  if (!s) return false;
  const { error } = await s.from("brand_leads").select("id").limit(1);
  return !error;
}

export async function setupStatus() {
  return {
    database: Boolean(db()),
    tables: await tablesReady(),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    mailbox: mailboxConfigured(),
    mailboxAddress: outreachAddress(),
    mailingAddress: Boolean(mailingAddress()),
    testAddress: Boolean(contactEmail),
    dailyLimit: dailyLimit(),
  };
}

// ---------------------------------------------------------------- creating and editing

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

const EDITABLE = ["contact_email", "contact_name", "contact_role", "contact_source_url", "notes", "status"] as const;
type LeadEdit = Partial<Pick<Lead, (typeof EDITABLE)[number]>> & { confirmContact?: boolean };

/** What the studio can set by hand. Changing the contact re-runs verification. */
export async function updateLead(id: string, edit: LeadEdit): Promise<LeadWithMessages> {
  const lead = await getLead(id);
  const patch: Record<string, unknown> = { updated_at: now() };
  for (const k of EDITABLE) if (edit[k] !== undefined) patch[k] = edit[k] === "" ? null : edit[k];
  if (typeof patch.contact_email === "string") patch.contact_email = normEmail(patch.contact_email);

  const contactChanged = (edit.contact_email !== undefined && patch.contact_email !== lead.contact_email) || (edit.contact_source_url !== undefined && patch.contact_source_url !== lead.contact_source_url);
  if (contactChanged) {
    const v = await verifyFor((patch.contact_email ?? lead.contact_email) as string | null, (patch.contact_source_url ?? lead.contact_source_url) as string | null);
    patch.contact_verified = v.verified;
    patch.verify_note = v.note;
  }
  if (edit.confirmContact) {
    const email = (patch.contact_email ?? lead.contact_email) as string | null;
    if (!email) throw new OutreachError("Add the contact's email first.");
    if (await isOptedOut(email)) throw new OutreachError("This address asked not to be contacted.");
    if (!(patch.contact_source_url ?? lead.contact_source_url)) throw new OutreachError("Add the page where the address is published first; it's the record that we may email it.");
    patch.contact_verified = true;
    patch.verify_note = "Confirmed by hand: the address is published on the source page.";
  }
  if (edit.status && ["skipped", "declined", "replied"].includes(edit.status)) {
    // Stopping a lead stops its follow-ups.
    await sb().from("outreach_messages").update({ status: "cancelled", updated_at: now() }).eq("lead_id", id).eq("status", "scheduled");
    if (edit.status === "replied") patch.replied_at = now();
  }
  const { error } = await sb().from("brand_leads").update(patch).eq("id", id);
  if (error) throw new OutreachError(`Couldn't save: ${error.message}`, 500);
  return getLead(id);
}

export async function deleteLead(id: string): Promise<void> {
  const lead = await getLead(id);
  if (lead.messages.some((m) => m.status === "sent")) throw new OutreachError("This brand has already been emailed, so it's kept as a record. Mark it Skipped instead.");
  const { error } = await sb().from("brand_leads").delete().eq("id", id);
  if (error) throw new OutreachError(`Couldn't delete: ${error.message}`, 500);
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

/** Edits to the subject or body of messages that haven't gone out. */
export async function editMessages(leadId: string, edits: { kind: MessageKind; subject?: string; body?: string }[]): Promise<LeadWithMessages> {
  for (const e of edits) {
    const patch: Record<string, unknown> = { updated_at: now() };
    if (e.subject !== undefined) patch.subject = e.subject;
    if (e.body !== undefined) patch.body = e.body;
    const { error } = await sb().from("outreach_messages").update(patch).eq("lead_id", leadId).eq("kind", e.kind).in("status", ["draft", "scheduled", "failed"]);
    if (error) throw new OutreachError(`Couldn't save: ${error.message}`, 500);
  }
  return getLead(leadId);
}

// ---------------------------------------------------------------- sending

function requireSendSetup() {
  if (!mailboxConfigured()) throw new OutreachError("The outreach mailbox isn't set up. Add OUTREACH_EMAIL_USER and OUTREACH_EMAIL_PASSWORD (a Zoho app password).", 503);
  if (!mailingAddress()) throw new OutreachError("Set the MAILING_ADDRESS environment variable first. Canada's anti-spam law requires a mailing address in every outreach email.", 503);
}

async function mediaKitAttachment() {
  const content = await renderMediaKit({ contactEmail: outreachAddress(), siteUrl: siteUrl() });
  return { filename: MEDIA_KIT_FILENAME, content, contentType: "application/pdf" };
}

function build(lead: Lead, body: string) {
  return composeEmail(body, { siteUrl: siteUrl(), mailingAddress: mailingAddress(), optoutUrl: optoutUrl(lead.optout_token) });
}

function unsubscribeHeaders(lead: Lead) {
  return { "List-Unsubscribe": `<${optoutUrl(lead.optout_token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

/** Marks a message as being sent, so two clicks (or a click and the cron) can't send it twice. */
async function claim(id: string, from: OutreachMessage["status"][]): Promise<boolean> {
  const { data } = await sb().from("outreach_messages").update({ status: "sending", updated_at: now() }).eq("id", id).in("status", from).select("id").maybeSingle();
  return Boolean(data);
}

export async function sendIntro(leadId: string): Promise<LeadWithMessages> {
  requireSendSetup();
  const lead = await getLead(leadId);
  const intro = lead.messages.find((m) => m.kind === "intro");
  if (!intro) throw new OutreachError("Write the email first.");
  if (!intro.subject.trim() || !intro.body.trim()) throw new OutreachError("The subject and body can't be empty.");
  if (/\[[^\]]{2,}\]/.test(intro.subject + intro.body)) throw new OutreachError("Fill in the [placeholders] first.");
  if (!["suggested", "ready"].includes(lead.status)) throw new OutreachError(`This brand is marked ${lead.status.replace("_", " ")}.`);
  if (!lead.contact_email) throw new OutreachError("Add the contact's email first.");
  if (!lead.contact_verified) throw new OutreachError("Confirm the contact first: the address must be published on the source page.");
  if (await isOptedOut(lead.contact_email)) throw new OutreachError("This address asked not to be contacted.");
  const limit = dailyLimit();
  if ((await sentSince(startOfUtcDay())) >= limit) throw new OutreachError(`That's today's limit of ${limit} emails, which keeps the mailbox's reputation safe. The rest can go tomorrow.`, 429);
  if (!(await claim(intro.id, ["draft", "failed"]))) throw new OutreachError("This email is already being sent.", 409);

  try {
    const { text, html } = build(lead, intro.body);
    const { messageId } = await sendMail({ to: lead.contact_email, subject: intro.subject.trim(), text, html, headers: unsubscribeHeaders(lead), attachments: [await mediaKitAttachment()] });
    const sentAt = new Date();
    await sb().from("outreach_messages").update({ status: "sent", message_id: messageId, sent_to: lead.contact_email, sent_at: sentAt.toISOString(), error: null, updated_at: now() }).eq("id", intro.id);
    for (const kind of ["followup1", "followup2"] as const) {
      const m = lead.messages.find((x) => x.kind === kind);
      if (m?.body.trim()) await sb().from("outreach_messages").update({ status: "scheduled", send_after: followUpDue(sentAt, kind).toISOString(), updated_at: now() }).eq("id", m.id);
    }
    await sb().from("brand_leads").update({ status: "sent", updated_at: now() }).eq("id", leadId);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await sb().from("outreach_messages").update({ status: "failed", error: message, updated_at: now() }).eq("id", intro.id);
    throw new OutreachError(`Sending failed: ${message}`, 502);
  }
  return getLead(leadId);
}

/** Sends the intro (as it stands) to the studio's own address, with the media kit. Changes nothing. */
export async function sendTest(leadId: string): Promise<string> {
  requireSendSetup();
  if (!contactEmail) throw new OutreachError("Set INQUIRY_TO_EMAIL to receive test sends.", 503);
  const lead = await getLead(leadId);
  const intro = lead.messages.find((m) => m.kind === "intro");
  if (!intro) throw new OutreachError("Write the email first.");
  const { text, html } = build(lead, intro.body);
  await sendMail({ to: contactEmail, subject: `[Test] ${intro.subject.trim()}`, text, html, attachments: [await mediaKitAttachment()] });
  return contactEmail;
}

/** Sends follow-ups that are due, within what's left of the daily cap. */
export async function sendDueFollowUps(): Promise<{ sent: number; failed: number; deferred: number }> {
  if (!mailboxConfigured() || !mailingAddress()) return { sent: 0, failed: 0, deferred: 0 };
  const { data, error } = await sb()
    .from("outreach_messages")
    .select("*, lead:brand_leads(*)")
    .eq("status", "scheduled")
    .lte("send_after", now())
    .order("send_after")
    .limit(50);
  if (error) throw new OutreachError(`Couldn't load follow-ups: ${error.message}`, 500);
  const due = (data ?? []) as (OutreachMessage & { lead: Lead })[];
  let room = Math.max(0, dailyLimit() - (await sentSince(startOfUtcDay())));
  let sent = 0;
  let failed = 0;

  for (const m of due) {
    const lead = m.lead;
    if (lead.status !== "sent" || !lead.contact_email || (await isOptedOut(lead.contact_email))) {
      await sb().from("outreach_messages").update({ status: "cancelled", updated_at: now() }).eq("id", m.id);
      continue;
    }
    if (room <= 0) break;
    const { data: intro } = await sb().from("outreach_messages").select("subject, message_id").eq("lead_id", lead.id).eq("kind", "intro").maybeSingle();
    const { data: earlier } = await sb().from("outreach_messages").select("message_id").eq("lead_id", lead.id).eq("status", "sent").order("sent_at");
    if (!intro?.message_id) continue;
    if (!(await claim(m.id, ["scheduled"]))) continue;
    const refs = (earlier ?? []).map((r) => r.message_id as string).filter(Boolean);
    try {
      const { text, html } = build(lead, m.body);
      const { messageId } = await sendMail({
        to: lead.contact_email,
        subject: followUpSubject(intro.subject),
        text,
        html,
        inReplyTo: refs[refs.length - 1],
        references: refs,
        headers: unsubscribeHeaders(lead),
      });
      await sb().from("outreach_messages").update({ status: "sent", message_id: messageId, sent_to: lead.contact_email, sent_at: now(), error: null, updated_at: now() }).eq("id", m.id);
      sent++;
      room--;
    } catch (err) {
      await sb().from("outreach_messages").update({ status: "failed", error: err instanceof Error ? err.message : String(err), updated_at: now() }).eq("id", m.id);
      failed++;
    }
  }
  return { sent, failed, deferred: due.length - sent - failed };
}

// ---------------------------------------------------------------- inbox

async function getState(key: string): Promise<string | undefined> {
  const { data } = await sb().from("outreach_state").select("value").eq("key", key).maybeSingle();
  return data?.value as string | undefined;
}

async function setState(key: string, value: string) {
  await sb().from("outreach_state").upsert({ key, value, updated_at: now() });
}

/** Reads new inbox mail and marks brands that replied or bounced, which stops their follow-ups. */
export async function processInbox(): Promise<{ read: number; replied: number; bounced: number }> {
  if (!mailboxConfigured()) return { read: 0, replied: 0, bounced: 0 };
  const [uidValidity, afterUid] = await Promise.all([getState("inbox_uidvalidity"), getState("inbox_last_uid")]);
  const scan = await scanInbox({ uidValidity, afterUid: afterUid ? Number(afterUid) : undefined });

  let replied = 0;
  let bounced = 0;
  if (scan.mail.length) {
    const { data: leads } = await sb().from("brand_leads").select("id, domain, contact_email, status").in("status", ["sent", "replied", "bounced"]);
    const ids = (leads ?? []).map((l) => l.id as string);
    const { data: msgs } = ids.length ? await sb().from("outreach_messages").select("lead_id, message_id").in("lead_id", ids).eq("status", "sent") : { data: [] };
    const known = buildKnown((leads ?? []) as { id: string; domain: string; contact_email: string | null }[], (msgs ?? []) as { lead_id: string; message_id: string | null }[]);
    const statusOf = new Map((leads ?? []).map((l) => [l.id as string, l.status as string]));

    for (const mail of scan.mail) {
      const match = matchIncoming(mail, known);
      if (!match || statusOf.get(match.leadId) !== "sent") continue;
      await sb().from("outreach_messages").update({ status: "cancelled", updated_at: now() }).eq("lead_id", match.leadId).eq("status", "scheduled");
      if (match.kind === "reply") {
        await sb().from("brand_leads").update({ status: "replied", replied_at: now(), updated_at: now() }).eq("id", match.leadId);
        replied++;
      } else {
        await sb().from("brand_leads").update({ status: "bounced", updated_at: now() }).eq("id", match.leadId);
        bounced++;
      }
      statusOf.set(match.leadId, match.kind === "reply" ? "replied" : "bounced");
    }
  }
  await setState("inbox_uidvalidity", scan.uidValidity);
  await setState("inbox_last_uid", String(scan.lastUid));
  return { read: scan.mail.length, replied, bounced };
}

// ---------------------------------------------------------------- opting out

/** Records an opt-out from the link in an email. Returns the address, or null for an unknown token. */
export async function optOut(token: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data: lead } = await sb().from("brand_leads").select("id, contact_email").eq("optout_token", token).maybeSingle();
  if (!lead) return null;
  if (lead.contact_email) await sb().from("outreach_optouts").upsert({ email: normEmail(lead.contact_email) });
  await sb().from("outreach_messages").update({ status: "cancelled", updated_at: now() }).eq("lead_id", lead.id).in("status", ["draft", "scheduled"]);
  await sb().from("brand_leads").update({ status: "opted_out", updated_at: now() }).eq("id", lead.id);
  return (lead.contact_email as string | null) ?? "";
}
