import "server-only";
import { EngineError } from "@/lib/engine/generate";
import { OutreachError } from "@/lib/outreach/store";

/** JSON error response for the outreach routes. */
export function errorResponse(err: unknown, label: string): Response {
  if (err instanceof OutreachError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof EngineError) return Response.json({ error: err.message }, { status: 502 });
  console.error(`[${label}]`, err);
  return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
}
