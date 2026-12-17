import Anthropic from "@anthropic-ai/sdk";
import { EngineError } from "@/lib/engine/generate";

/**
 * The Anthropic client for outreach. Research needs Anthropic's server-side web search and web
 * fetch, which OpenRouter doesn't run, so this always uses ANTHROPIC_API_KEY directly.
 */
export const OUTREACH_MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;

export function outreachClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new EngineError("Add ANTHROPIC_API_KEY to the environment (in Netlify and .env.local) to use brand outreach.");
  client ??= new Anthropic();
  return client;
}

export const outreachConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Shared request settings: if a safety classifier declines, the API retries on a suitable model in the same call. */
export const fallback = () => ({ betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const });

/** Turns SDK errors into messages the studio can show. */
export function toEngineError(err: unknown): unknown {
  if (err instanceof EngineError) return err;
  if (err instanceof Anthropic.AuthenticationError) return new EngineError("The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.");
  if (err instanceof Anthropic.RateLimitError) return new EngineError("Too many requests right now. Wait a minute and try again.");
  if (err instanceof Anthropic.BadRequestError)
    return new EngineError(err.message.includes("credit balance") ? "The Anthropic account is out of credit. Top it up in the Anthropic Console (Plans & Billing)." : `Request rejected: ${err.message}`);
  if (err instanceof Anthropic.APIError) return new EngineError(`The AI service had a problem (${err.status ?? "network"}). Try again.`);
  return err;
}
