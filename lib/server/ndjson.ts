import "server-only";
import { EngineError } from "@/lib/engine/generate";
import { OutreachError } from "./outreach";

export type Send = (o: object) => void;

/**
 * Streams newline-delimited JSON events from a long-running task, with a keep-alive line every
 * few seconds so the connection isn't dropped while the AI is thinking. The task's own events
 * are passed through; a thrown EngineError or OutreachError becomes {"type":"error","message":…}.
 */
export function ndjson(task: (send: Send) => Promise<void>, label: string): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const send: Send = (o) => {
        if (open) controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      };
      const ping = setInterval(() => send({ type: "ping" }), 8_000);
      try {
        await task(send);
      } catch (err) {
        const known = err instanceof EngineError || err instanceof OutreachError;
        if (!known) console.error(`[${label}]`, err);
        send({ type: "error", message: known ? (err as Error).message : "Something went wrong. Try again." });
      } finally {
        clearInterval(ping);
        open = false;
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}

/** JSON error response for the outreach routes. */
export function errorResponse(err: unknown, label: string): Response {
  if (err instanceof OutreachError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof EngineError) return Response.json({ error: err.message }, { status: 502 });
  console.error(`[${label}]`, err);
  return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
}
