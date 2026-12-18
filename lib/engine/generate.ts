import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { FORMAT_IDS, requestSchema, type ContentPack, type FormatId } from "./schema";
import { ideaMessage, systemPrompt } from "./prompt";

/**
 * Which service runs the engine: OpenRouter when OPENROUTER_API_KEY is set, otherwise the
 * Anthropic API directly. Same model, prompt and output format either way.
 */
export const ENGINE_MODEL = { openrouter: "anthropic/claude-opus-5.5", anthropic: "claude-opus-5-5" } as const;

export type Provider = keyof typeof ENGINE_MODEL;

export function engineProvider(): Provider | null {
  if (process.env.OPENROUTER_API_KEY) return "openrouter";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

export class EngineError extends Error {}

export type Opts = { onProgress?: (chars: number) => void; signal?: AbortSignal };
export type IdeaInput = { idea: string; notes?: string; formats?: readonly FormatId[] };
/** One structured request: the brand system prompt, this user message, and the JSON shape to return. */
type Req = { schema: z.ZodObject; name: string; user: string; effort: "low" | "medium" | "high"; maxTokens: number };

/**
 * Turns one idea into a content pack. Server-only: it reads the brand files from disk and
 * uses the API key from the environment. Streams under the hood so long generations don't
 * hit HTTP timeouts; `onProgress` gets the character count as text arrives.
 */
export async function generatePack(input: IdeaInput, opts: Opts = {}): Promise<ContentPack> {
  const formats = input.formats?.length ? FORMAT_IDS.filter((f) => input.formats!.includes(f)) : FORMAT_IDS;
  const req: Req = { schema: requestSchema(formats), name: "content_pack", user: ideaMessage(input.idea, input.notes, formats), effort: "high", maxTokens: 32000 };
  return (await runStructured(req, opts)) as ContentPack;
}

/** Sends one request with the brand system prompt and returns the parsed, validated JSON. */
export async function runStructured(req: Req, opts: Opts = {}): Promise<unknown> {
  const provider = engineProvider();
  if (!provider) throw new EngineError("Add OPENROUTER_API_KEY (or ANTHROPIC_API_KEY) to the environment to use the idea engine.");
  const text = provider === "openrouter" ? await viaOpenRouter(req, opts) : await viaAnthropic(req, opts);

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new EngineError("The engine returned something that wasn't valid JSON. Try again.");
  }
  const parsed = req.schema.safeParse(json);
  if (!parsed.success) throw new EngineError("The engine returned an unexpected format. Try again.");
  return parsed.data;
}

// ---------------------------------------------------------------- OpenRouter

/** The pack schema as strict JSON Schema: every field required, no extra keys. */
function strictSchema(schema: z.ZodObject): Record<string, unknown> {
  const tighten = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(tighten);
    if (!node || typeof node !== "object") return node;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) if (k !== "$schema") out[k] = tighten(v);
    if (out.type === "object" && out.properties && typeof out.properties === "object") {
      out.required = Object.keys(out.properties);
      out.additionalProperties = false;
    }
    return out;
  };
  return tighten(z.toJSONSchema(schema)) as Record<string, unknown>;
}

async function viaOpenRouter(input: Req, opts: Opts): Promise<string> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    signal: opts.signal,
    headers: {
      authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "content-type": "application/json",
      "x-title": "TNC Studio",
    },
    body: JSON.stringify({
      model: ENGINE_MODEL.openrouter,
      stream: true,
      max_tokens: input.maxTokens,
      reasoning: { effort: input.effort },
      // Only route to providers that honour the JSON schema.
      provider: { require_parameters: true },
      response_format: { type: "json_schema", json_schema: { name: input.name, strict: true, schema: strictSchema(input.schema) } },
      messages: [
        // cache_control lets the long, unchanging brand prompt be cached between ideas.
        { role: "system", content: [{ type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } }] },
        { role: "user", content: input.user },
      ],
    }),
  });

  if (!res.ok || !res.body) {
    const j = await res.json().catch(() => ({}));
    throw new EngineError(openRouterError(res.status, j?.error?.message));
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  let finish: string | null = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      // Blank lines separate events; lines starting with ":" are keep-alive comments.
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      const evt = JSON.parse(data);
      if (evt.error) throw new EngineError(openRouterError(evt.error.code, evt.error.message));
      const choice = evt.choices?.[0];
      const delta: string | undefined = choice?.delta?.content;
      if (delta) {
        text += delta;
        opts.onProgress?.(text.length);
      }
      if (choice?.finish_reason) finish = choice.finish_reason;
    }
  }
  if (finish === "length") throw new EngineError("The reply was cut off before it finished. Try again.");
  if (finish === "content_filter") throw new EngineError("The model declined this idea. Try rewording it.");
  if (!text) throw new EngineError("The engine returned nothing. Try again.");
  return text;
}

function openRouterError(status: number | string | undefined, message?: string): string {
  switch (Number(status)) {
    case 401:
      return "The OpenRouter API key was rejected. Check OPENROUTER_API_KEY.";
    case 402:
      return "The OpenRouter account is out of credit. Add credit at openrouter.ai/credits.";
    case 429:
      return "Too many requests right now. Wait a minute and try again.";
    default:
      return `The AI service had a problem${message ? `: ${message}` : ""}. Try again.`;
  }
}

// ---------------------------------------------------------------- Anthropic (direct)

let anthropic: Anthropic | null = null;

async function viaAnthropic(input: Req, opts: Opts): Promise<string> {
  anthropic ??= new Anthropic();
  try {
    const stream = anthropic.beta.messages.stream(
      {
        model: ENGINE_MODEL.anthropic,
        max_tokens: input.maxTokens,
        // If a safety classifier declines, the API retries on a suitable model in the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: input.effort, format: zodOutputFormat(input.schema) },
        system: [{ type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: input.user }],
      },
      { signal: opts.signal },
    );
    let chars = 0;
    stream.on("text", (delta) => {
      chars += delta.length;
      opts.onProgress?.(chars);
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") throw new EngineError("The model declined this idea. Try rewording it.");
    if (message.stop_reason === "max_tokens") throw new EngineError("The reply was cut off before it finished. Try again.");
    return message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  } catch (err) {
    if (err instanceof EngineError) throw err;
    if (err instanceof Anthropic.AuthenticationError) throw new EngineError("The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.");
    if (err instanceof Anthropic.RateLimitError) throw new EngineError("Too many requests right now. Wait a minute and try again.");
    if (err instanceof Anthropic.BadRequestError)
      throw new EngineError(err.message.includes("credit balance") ? "The Anthropic account is out of credit. Top it up in the Anthropic Console (Plans & Billing)." : `Request rejected: ${err.message}`);
    if (err instanceof Anthropic.APIError) throw new EngineError(`The AI service had a problem (${err.status ?? "network"}). Try again.`);
    throw err;
  }
}
