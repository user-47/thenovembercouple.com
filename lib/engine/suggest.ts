import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { pillars } from "@/content/pillars";
import { rawDestinations } from "@/content/destinations";
import { runStructured, type Opts } from "./generate";

export const SUGGESTION_FORMATS = ["carousel", "reel", "story"] as const;
export const SUGGESTION_COUNT = 5;

export const SuggestionsSchema = z.object({
  ideas: z
    .array(
      z.object({
        title: z.string().describe("The idea as a short working title, 4–10 words."),
        summary: z.string().describe("One or two sentences, max 200 characters: the angle and why our followers would save or share it."),
        pillar: z.enum(pillars.map((p) => p.slug) as [string, ...string[]]),
        format: z.enum(SUGGESTION_FORMATS).describe("The format that suits the idea best."),
      }),
    )
    .describe(`Exactly ${SUGGESTION_COUNT} ideas.`),
});

export type Suggestion = z.infer<typeof SuggestionsSchema>["ideas"][number];

/** What the account has to draw on: trips on the site and journal posts already written. */
function contentContext(): string {
  const trips = rawDestinations.map(({ destination }) => {
    const d = destination as {
      name: string;
      status: string;
      ourTrip?: { start?: string; end?: string; label?: string };
      weDid?: string[];
    };
    const when = d.ourTrip?.start ? `${d.ourTrip.start} to ${d.ourTrip.end}` : (d.ourTrip?.label ?? "");
    const did = d.weDid?.length ? `; things we did: ${d.weDid.join(", ")}` : "";
    return `- ${d.name} (${d.status === "live" ? "trip done" : "planned, not taken yet"}, ${when}${did})`;
  });
  let posts: string[] = [];
  try {
    const dir = path.join(process.cwd(), "content/journal");
    posts = readdirSync(dir)
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => readFileSync(path.join(dir, f), "utf8").match(/^title:\s*"?(.+?)"?\s*$/m)?.[1])
      .filter((t): t is string => Boolean(t))
      .map((t) => `- ${t}`);
  } catch {}
  return `<our_trips>\n${trips.join("\n")}\n</our_trips>\n\n<journal_posts_already_written>\n${posts.join("\n") || "- none"}\n</journal_posts_already_written>`;
}

export function suggestMessage(input: { focus?: string; avoid: string[]; today?: Date }): string {
  const today = (input.today ?? new Date()).toLocaleDateString("en-CA", {
    timeZone: "America/Edmonton",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const avoid = input.avoid.length ? `\n<ideas_we_already_have>\n${input.avoid.map((a) => `- ${a}`).join("\n")}\n</ideas_we_already_have>\n` : "";
  const focus = input.focus?.trim() ? `\n<focus>\n${input.focus.trim()}\n</focus>\nKeep every idea within this focus.\n` : "";
  return `This time, don't write content. Suggest ${SUGGESTION_COUNT} post ideas we could make next.

Today is ${today} in Calgary.

${contentContext()}
${avoid}${focus}
What makes a good idea for us:
- Useful to busy parents: an answer, a shortcut, a number, or what it's really like with a 3- and 5-year-old.
- Timely where it helps: the season, holidays and school breaks coming up, what's happening in Calgary, what people are planning right now.
- Something we can actually make. Build on trips we've taken and everyday family life. Don't assume experiences, purchases or places we haven't mentioned; an idea can ask us to try something or share our take.
- Different from each other and from the ideas we already have: mix pillars and formats (carousel, Reel, or a Story set).
- Titles in our voice, plain and specific. No clichés from the voice guide's avoid list.`;
}

export async function suggestIdeas(input: { focus?: string; avoid: string[] }, opts: Opts = {}): Promise<Suggestion[]> {
  const out = (await runStructured(
    {
      schema: SuggestionsSchema,
      name: "idea_list",
      user: suggestMessage(input),
      effort: "medium",
      maxTokens: 8000,
    },
    opts,
  )) as z.infer<typeof SuggestionsSchema>;
  return out.ideas.slice(0, SUGGESTION_COUNT);
}
