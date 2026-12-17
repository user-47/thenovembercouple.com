import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { EngineError } from "@/lib/engine/generate";
import { fallback, OUTREACH_MODEL, outreachClient, toEngineError } from "./claude";
import { draftMessage, outreachSystemPrompt } from "./prompt";
import { DraftSchema, type Draft, type Lead } from "./schema";

type DraftInput = Pick<Lead, "name" | "website" | "category" | "why_fit" | "hook" | "pitch_service" | "contact_name" | "contact_role">;

/** Writes the intro email and both follow-ups for one brand. Server-only. */
export async function draftEmails(lead: DraftInput, notes?: string, opts: { signal?: AbortSignal } = {}): Promise<Draft> {
  const anthropic = outreachClient();
  try {
    const stream = anthropic.beta.messages.stream(
      {
        model: OUTREACH_MODEL,
        max_tokens: 16000,
        ...fallback(),
        thinking: { type: "adaptive" },
        output_config: { effort: "high", format: zodOutputFormat(DraftSchema) },
        system: [{ type: "text", text: outreachSystemPrompt(), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: draftMessage(lead, notes) }],
      },
      { signal: opts.signal },
    );
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") throw new EngineError("The model declined to write this email. Try different notes.");
    if (message.stop_reason === "max_tokens") throw new EngineError("The draft was cut off before it finished. Try again.");
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new EngineError("The draft came back in an unexpected format. Try again.");
    }
    const parsed = DraftSchema.safeParse(json);
    if (!parsed.success) throw new EngineError("The draft came back in an unexpected format. Try again.");
    return parsed.data;
  } catch (err) {
    throw toEngineError(err);
  }
}
