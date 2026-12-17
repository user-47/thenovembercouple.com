import { readFileSync } from "node:fs";
import path from "node:path";
import { categoryLabel, type CategoryId, type Lead } from "./schema";

/**
 * Prompts for brand outreach. The system prompt holds only stable content (brand files and the
 * media kit, read fresh each call so edits apply at once) so it caches across runs; everything
 * that changes per request goes in the user message.
 */
const readDisk = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

/** The files the outreach prompts are built from. */
export const OUTREACH_BRAND_FILES = ["BRAND.md", "content/brand/voice.md", "content/media-kit.json"] as const;

let provided: Record<string, string> | null = null;

/** Reads the brand files from disk, for handing to a background job. */
export const readBrandFiles = (): Record<string, string> => Object.fromEntries(OUTREACH_BRAND_FILES.map((f) => [f, readDisk(f)]));

/**
 * Uses these file contents instead of reading the disk. The Netlify background function calls it
 * with the files the studio route read, because its own bundle doesn't ship them.
 */
export function provideBrandFiles(files: Record<string, string> | undefined) {
  provided = files && OUTREACH_BRAND_FILES.every((f) => typeof files[f] === "string") ? files : null;
}

const read = (file: string) => provided?.[file] ?? readDisk(file);

interface MediaKit {
  statement: string;
  stats: { label: string; value: string | null }[];
  audience: { topCountries: string[]; ageRange: string | null; gender: string | null };
  services: { title: string; body: string }[];
  partners: { name: string }[];
  caseStudies: { brand: string; brief: string; deliverables: string; results: string }[];
  servicesNote: string;
}

export const loadMediaKit = (): MediaKit => JSON.parse(read("content/media-kit.json"));

/** Stats with a real value. Brands expect numbers, so the studio warns while this is empty. */
export const filledStats = (kit: MediaKit) => kit.stats.filter((s): s is { label: string; value: string } => Boolean(s.value));

function mediaKitText(kit: MediaKit): string {
  const stats = filledStats(kit);
  const aud = [kit.audience.ageRange && `ages ${kit.audience.ageRange}`, kit.audience.gender, kit.audience.topCountries.length ? `top countries ${kit.audience.topCountries.join(", ")}` : null].filter(Boolean);
  return [
    `Statement: ${kit.statement}`,
    `Numbers: ${stats.length ? stats.map((s) => `${s.label}: ${s.value}`).join("; ") : "none published yet. Never mention follower counts, reach or engagement."}`,
    aud.length ? `Audience: ${aud.join(", ")}` : "",
    `Services:\n${kit.services.map((s) => `- ${s.title}: ${s.body}`).join("\n")}`,
    kit.servicesNote,
    `Past partners: ${kit.partners.length ? kit.partners.map((p) => p.name).join(", ") : "none listed yet. Never claim or imply past brand partnerships."}`,
    kit.caseStudies.length ? `Case studies:\n${kit.caseStudies.map((c) => `- ${c.brand}: ${c.brief} (${c.results})`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function outreachSystemPrompt(): string {
  return `You help The November Couple (@thenovembercouple) find brand partners and write to them. They are Olumide and Tosin, a Calgary, Canada family of four with kids aged 3 and 5, who share family travel, food, home and lifestyle on Instagram, YouTube and their website thenovembercouple.com (which has interactive trip planners and practical guides).

<brand_guidelines>
${read("BRAND.md")}
</brand_guidelines>

<voice_guide>
${read("content/brand/voice.md")}
</voice_guide>

<media_kit>
${mediaKitText(loadMediaKit())}
</media_kit>

Everything you produce is reviewed by Olumide and Tosin before anything is sent. Accuracy matters more than volume: a wrong fact or a wrong address goes out under their names.`;
}

const CATEGORY_GUIDE: Record<CategoryId, string> = {
  family: "Family and kids' brands: kids' gear, travel gear for families, toys and books that travel well, family-friendly hotels, resorts and attractions, kids' clothing and snacks.",
  travel: "Travel brands: hotels and resorts (especially family-friendly ones), tour operators, attractions, tourism boards, airlines, luggage and travel accessories, travel insurance and eSIMs.",
  food: "Food brands: family-friendly restaurants and chains, snack and pantry brands kids eat, kitchen products, food tours and food experiences in places they travel.",
};

export function researchMessage(category: CategoryId, notes: string | undefined, exclude: string[]): string {
  return `Find ONE brand for us to pitch, in this category: ${categoryLabel(category)}.
${CATEGORY_GUIDE[category]}
${notes?.trim() ? `\n<our_notes>\n${notes.trim()}\n</our_notes>\n` : ""}
${exclude.length ? `Don't suggest any of these brands; we already have them:\n${exclude.map((d) => `- ${d}`).join("\n")}\n` : ""}
How to choose:
- A real, specific fit for a Calgary family of four with young kids who travel, not just "a family brand". The brand should plausibly want to reach parents who travel.
- It should already work with creators or run influencer, ambassador or affiliate programs, or be the kind of brand that does (mid-size and growing brands answer more often than giants).
- Prefer brands available in Canada (or in places we travel), unless our notes say otherwise.
- Family-safe only: no alcohol, gambling, cannabis, vaping, weight-loss, crypto or payday loans.

How to find the contact (this is a legal requirement, not a preference):
- We may only email an address the brand itself publishes for this purpose: partnerships, influencer, collaborations, PR, press, media or marketing. It must be on the brand's own website (or its official press or media page).
- Open the page with web_fetch and check that the address is actually on it. Copy it exactly.
- Never guess an address from a pattern (like firstname@brand.com), and never take one from LinkedIn, data brokers or directories.
- A general hello@ or info@ address is acceptable only if the brand publishes no better one.
- If the brand only offers a contact form, leave contactEmail empty and put the form's URL in contactSourceUrl.

For the hook, find something current (from the last few months) that gives a genuine reason to write now, and say when it happened.

When you have one brand, call submit_brand exactly once with your findings. Don't write anything after it.`;
}

export function draftMessage(lead: Pick<Lead, "name" | "website" | "category" | "why_fit" | "hook" | "pitch_service" | "contact_name" | "contact_role">, notes?: string): string {
  return `Write the outreach emails for this brand.

<brand>
Name: ${lead.name}
Website: ${lead.website}
Category: ${categoryLabel(lead.category)}
Why it fits: ${lead.why_fit}
Current hook: ${lead.hook}
Service to pitch: ${lead.pitch_service}
Recipient: ${lead.contact_name || "(no name: greet the team, e.g. 'Hi [Brand] team,')"}${lead.contact_role ? `, ${lead.contact_role}` : ""}
</brand>
${notes?.trim() ? `\n<our_notes>\n${notes.trim()}\n</our_notes>\n` : ""}
How to write it:
- Sound like us: warm, specific, plain-spoken, two parents talking to people, not an agency. "We", short paragraphs, no buzzwords ("synergy", "leverage", "elevate", "game-changer"), no exclamation-mark pile-ups, no emoji.
- Open with the hook in a sentence that shows we actually know the brand. Then one or two sentences on who we are (Calgary family of four, kids 3 and 5) and why our audience is a fit.
- Pitch ONE concrete idea built on the service above, specific to this brand (what we'd make and where it would live). Not a menu of everything we do.
- Mention that our media kit is attached. Don't paste links; our footer adds the website link.
- End with one easy ask, like whether they'd be open to a quick chat or who the right person is.
- Only use facts from the brand details, our notes and the media kit. Never invent numbers, past partnerships, trips or experiences with the brand. If an idea needs a detail only we know, write it as a [placeholder] in square brackets.
- Canadian spelling. Typographic apostrophes (’).
- The follow-ups go in the same thread, so they have no subject. Each adds something new rather than "just checking in".`;
}

