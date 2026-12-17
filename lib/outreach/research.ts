import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { EngineError } from "@/lib/engine/generate";
import { fallback, OUTREACH_MODEL, outreachClient, toEngineError } from "./claude";
import { outreachSystemPrompt, researchMessage } from "./prompt";
import { BrandFindingSchema, type BrandFinding, type CategoryId } from "./schema";

type Opts = { onStep?: (text: string) => void; signal?: AbortSignal };

/** Server-paused turns resumed before giving up, and reminders to call submit_brand. */
const MAX_RESUMES = 6;
const MAX_NUDGES = 1;

const SUBMIT_TOOL = {
  name: "submit_brand",
  description: "Submit the one brand you found, with its verified contact. Call this exactly once, at the end.",
  input_schema: z.toJSONSchema(BrandFindingSchema) as Anthropic.Beta.BetaTool.InputSchema,
  strict: true,
  // Stream the input as it's written; it's validated with zod below because the server no longer does.
  eager_input_streaming: true,
};

/**
 * Researches one brand in a category with Claude, web search and web fetch, and returns what
 * it found through the submit_brand tool. Server-only. `exclude` lists domains already in the
 * pipeline so the same brand isn't suggested twice.
 */
export async function researchBrand(input: { category: CategoryId; notes?: string; exclude: string[] }, opts: Opts = {}): Promise<BrandFinding> {
  const anthropic = outreachClient();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: researchMessage(input.category, input.notes, input.exclude) }];
  let container: string | undefined;
  let resumes = 0;
  let nudges = 0;

  try {
    for (;;) {
      const stream = anthropic.beta.messages.stream(
        {
          model: OUTREACH_MODEL,
          max_tokens: 32000,
          ...fallback(),
          thinking: { type: "adaptive" },
          output_config: { effort: "high" },
          system: [{ type: "text", text: outreachSystemPrompt(), cache_control: { type: "ephemeral" } }],
          tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 8 }, { type: "web_fetch_20260318", name: "web_fetch", max_uses: 8 }, SUBMIT_TOOL],
          messages,
          ...(container ? { container } : {}),
        },
        { signal: opts.signal },
      );
      stream.on("contentBlock", (block) => {
        if (block.type !== "server_tool_use") return;
        const i = block.input as { query?: string; url?: string };
        if (block.name === "web_search" && i.query) opts.onStep?.(`Searching: ${i.query}`);
        else if (block.name === "web_fetch" && i.url) opts.onStep?.(`Reading: ${i.url}`);
      });
      const message = await stream.finalMessage();
      container = message.container?.id ?? container;

      if (message.stop_reason === "refusal") throw new EngineError("The model declined this search. Try different notes.");
      if (message.stop_reason === "max_tokens") throw new EngineError("The research ran too long and was cut off. Try again.");

      const submit = message.content.find((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use" && b.name === "submit_brand");
      if (submit) {
        const parsed = BrandFindingSchema.safeParse(submit.input);
        if (!parsed.success) throw new EngineError("The research came back in an unexpected format. Try again.");
        return parsed.data;
      }

      if (message.stop_reason === "pause_turn") {
        // The server paused its own tool loop: send the turn back unchanged and it resumes.
        if (++resumes > MAX_RESUMES) throw new EngineError("The research didn't finish. Try again.");
        messages.push({ role: "assistant", content: message.content });
        continue;
      }

      // It ended without calling submit_brand: remind it once.
      if (++nudges > MAX_NUDGES) throw new EngineError("No suitable brand was found this time. Try again or change the notes.");
      messages.push({ role: "assistant", content: message.content });
      messages.push({ role: "user", content: "Call submit_brand now with the best brand you found. Leave the contact fields empty if you couldn't confirm an address." });
    }
  } catch (err) {
    throw toEngineError(err);
  }
}
