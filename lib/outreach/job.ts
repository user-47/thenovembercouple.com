import { EngineError } from "@/lib/engine/generate";
import { draftEmails } from "./draft";
import { provideBrandFiles } from "./prompt";
import { researchBrand } from "./research";
import { claimJob, getLead, insertLead, knownDomains, OutreachError, saveDraft, updateJob, verifyFor, type Job } from "./store";

/** Stop a little before Netlify's 15-minute cap, so the job ends with a message instead of vanishing. */
const TIME_LIMIT_MS = 14 * 60_000;
const MAX_STEPS = 60;

const message = (err: unknown) => {
  if (err instanceof EngineError || err instanceof OutreachError) return err.message;
  if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return "This took too long and was stopped. Try again.";
  console.error("[outreach:job]", err);
  return "Something went wrong. Try again.";
};

/**
 * Works one outreach job: finds a brand and drafts its emails ("discover"), or rewrites a lead's
 * emails ("draft"). Progress lines and the result go to the job's row, which the studio polls.
 * Never throws: Netlify retries a background function that fails, and claimJob makes a retry a no-op.
 */
export async function runJob(id: string): Promise<void> {
  let job: Job | null;
  try {
    job = await claimJob(id);
  } catch (err) {
    console.error("[outreach:job] claim", err);
    return;
  }
  if (!job) return;

  provideBrandFiles(job.input.files);
  const signal = AbortSignal.timeout(TIME_LIMIT_MS);
  const steps: string[] = [];
  let writes = Promise.resolve();
  const step = (text: string) => {
    steps.push(text);
    if (steps.length > MAX_STEPS) steps.shift();
    const snapshot = [...steps];
    writes = writes.then(() => updateJob(id, { steps: snapshot }));
  };
  let leadId: string | null = null;

  try {
    const input = job.input;
    if (input.kind === "discover") {
      step("Looking for a brand that fits…");
      const exclude = await knownDomains();
      const finding = await researchBrand({ category: input.category, notes: input.notes, exclude }, { signal, onStep: step });
      step(`Checking the contact for ${finding.name}…`);
      const verification = await verifyFor(finding.contactEmail, finding.contactSourceUrl);
      const lead = await insertLead(finding, input.category, verification);
      if (!lead) throw new OutreachError(`${finding.name} is already in your list. Try again for a different brand.`);
      leadId = lead.id;
      await writes;
      await updateJob(id, { lead_id: leadId });
      step(`Writing to ${lead.name}…`);
      try {
        await saveDraft(lead.id, await draftEmails(lead, input.notes, { signal }));
      } catch (err) {
        throw new OutreachError(`Found ${lead.name}, but couldn't write the emails: ${message(err)} Open it and press Write the email.`);
      }
    } else {
      leadId = input.leadId;
      const lead = await getLead(input.leadId);
      step(`Writing to ${lead.name}…`);
      await saveDraft(lead.id, await draftEmails(lead, input.notes ?? lead.notes ?? undefined, { signal }));
    }
    await writes;
    await updateJob(id, { status: "done", steps, lead_id: leadId });
  } catch (err) {
    await writes;
    await updateJob(id, { status: "failed", steps, lead_id: leadId, error: message(err) });
  } finally {
    provideBrandFiles(undefined);
  }
}
