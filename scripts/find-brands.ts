/**
 * Researches a brand from the terminal with the same code as /admin/outreach, checks its contact
 * and drafts the emails. Prints the result; it doesn't save to the database or send anything.
 *   npm run leads -- family|travel|food [--notes "Canadian brands"] [--out lead.json]
 */
import { writeFileSync } from "node:fs";
import { draftEmails } from "@/lib/outreach/draft";
import { researchBrand } from "@/lib/outreach/research";
import { CATEGORY_IDS, domainOf, type CategoryId } from "@/lib/outreach/schema";
import { verifyContact } from "@/lib/outreach/verify";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Fine when the variables are already in the environment.
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args.splice(i, 2)[1];
};
const notes = flag("notes");
const out = flag("out");
const category = args[0] as CategoryId;
if (!CATEGORY_IDS.includes(category)) {
  console.error(`Usage: npm run leads -- ${CATEGORY_IDS.join("|")} [--notes "..."] [--out lead.json]`);
  process.exit(1);
}

async function main() {
  const started = Date.now();
  const finding = await researchBrand({ category, notes, exclude: [] }, { onStep: (t) => console.error(`  ${t}`) });
  console.error(`Checking ${finding.contactEmail || "(no address)"}…`);
  const check = await verifyContact({ email: finding.contactEmail, sourceUrl: finding.contactSourceUrl, optedOut: false });
  console.error("Writing the emails…");
  const draft = await draftEmails({
    name: finding.name,
    website: finding.website,
    category,
    why_fit: finding.whyFit,
    hook: finding.hook,
    pitch_service: finding.pitchService,
    contact_name: finding.contactName || null,
    contact_role: finding.contactRole || null,
  }, notes);
  console.error(`Done in ${Math.round((Date.now() - started) / 1000)}s.\n`);

  if (out) writeFileSync(out, JSON.stringify({ category, finding, check, draft }, null, 2));
  console.log(`# ${finding.name} (${domainOf(finding.website) ?? finding.website})

${finding.whyFit}

Hook: ${finding.hook}
Pitch: ${finding.pitchService}
Contact: ${finding.contactEmail || "none found"}${finding.contactRole ? ` (${finding.contactRole})` : ""}
Source: ${finding.contactSourceUrl || "none"}
Check: ${check.verified ? "OK" : "NOT CONFIRMED"}: ${check.note}

## ${draft.intro.subject}

${draft.intro.body}

## Follow-up 1

${draft.followup1.body}

## Follow-up 2

${draft.followup2.body}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
