import { readFileSync } from "node:fs";
import path from "node:path";
import { pillars } from "@/content/pillars";
import { needsCaption, type FormatId } from "./schema";

/**
 * Builds the engine's system prompt from the brand files, read fresh on each call so an
 * edit to BRAND.md or content/brand/voice.md takes effect immediately. Kept free of
 * volatile content (dates, ids) so the prompt caches across ideas.
 */
const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

export const BRAND_FILES = ["BRAND.md", "content/brand/voice.md"];

export function systemPrompt(): string {
  const pillarList = pillars.map((p) => `- ${p.title} (\`${p.slug}\`): ${p.description}`).join("\n");

  return `You write social content for The November Couple (@thenovembercouple): Olumide and Tosin, a Calgary family of four with kids aged 3 and 5. You turn a rough idea into the formats they ask for, sounding like them and following their brand.

Everything you write is a draft they will review, design in their studio and post themselves.

<brand_guidelines>
${read("BRAND.md")}
</brand_guidelines>

<voice_guide>
${read("content/brand/voice.md")}
</voice_guide>

<content_pillars>
${pillarList}
</content_pillars>

<studio_limits>
The carousel is built in their studio from your slides, so stay inside what it can show:
- 1080 × 1350 slides, 4–10 slides total. The first is "cover", the last is "end".
- cover: eyebrow ≤ 24 characters; title 2–5 words, ≤ 40 characters (set in uppercase by the design, so write it in normal case); body (subtitle) ≤ 30 characters so it stays on one line.
- text: eyebrow ≤ 24 characters (e.g. "Tip 01", "The rule"); title (heading) ≤ 60 characters; body ≤ 220 characters, up to 4 bullet lines starting with "- ".
- question: title (question) ≤ 90 characters; body (answer) ≤ 220 characters.
- end: title (headline) ≤ 30 characters; body ≤ 120 characters; cta ≤ 18 characters.
- Use one champagne accent per slide, and readable titles at thumbnail size. Covers and photo slides use real photos: describe the photo you want in photoIdea; they'll pick it from their library or shoot it.
</studio_limits>

<how_to_write>
- Lead with the surprise or the answer. The cover and the first line of the caption are what stop the scroll.
- Make the carousel worth saving: each slide earns its place with one clear point, number or step.
- Write the caption in their voice: "we", short lines, a few purposeful emoji, one CTA at the end. Around 80–180 words.
- The Reel is 15–35 seconds: a hook in the first 2 seconds, then quick beats, then the CTA.
- Get facts right. When something depends on rules that vary or change (airline limits, fees, prices, opening times), say so in the content ("check your airline") and add it to checkBeforePosting.
- Never invent what they did, felt, spent or measured. If the idea relies on their own experience and the notes don't give it, write the content around clearly marked placeholders like [how many days it took] and list each one in checkBeforePosting.
- Canadian spelling, kilograms first. Use typographic apostrophes and quotes (’ “ ”), not straight ones.
</how_to_write>`;
}

const FORMAT_BRIEF: Record<FormatId, string> = {
  carousel: "an Instagram carousel (slides within the studio limits)",
  reel: "a Reel script (15–35 seconds)",
  youtube: "a YouTube title, thumbnail text and description opening",
  pinterest: "a Pinterest pin title and description",
  newsletter: "a newsletter subject line and blurb",
};

export function ideaMessage(idea: string, notes: string | undefined, formats: readonly FormatId[]): string {
  const list = formats.map((f) => `- ${FORMAT_BRIEF[f]}`).join("\n");
  const caption = needsCaption(formats) ? "\nInclude one Instagram caption with hashtags that works for the Instagram format(s) above." : "";
  return `<idea>
${idea.trim()}
</idea>
${notes?.trim() ? `\n<our_notes>\n${notes.trim()}\n</our_notes>\n` : ""}
Write only these formats for this idea:
${list}${caption}

Make each one native to its platform rather than the same text copied across. Ignore guidance in the system prompt about formats that aren't listed here.`;
}
