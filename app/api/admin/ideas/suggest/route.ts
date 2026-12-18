import { z } from "zod";
import { EngineError, engineProvider } from "@/lib/engine/generate";
import { suggestIdeas } from "@/lib/engine/suggest";

// Signed-in studio users only (middleware.ts guards /api/admin).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({
  focus: z.string().trim().max(300).optional(),
  /** Titles already in the lists, so the new ideas don't repeat them. */
  avoid: z.array(z.string().trim().max(300)).max(80).default([]),
});

/**
 * Suggests a short list of post ideas. Streams newline-delimited JSON like /api/admin/ideas:
 *   {"type":"progress","chars":123}  …  {"type":"done","ideas":[…]}  or  {"type":"error","message":"…"}
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  if (!engineProvider())
    return Response.json(
      {
        error: "Add OPENROUTER_API_KEY to the environment (in Netlify and .env.local) to use the idea engine.",
      },
      { status: 503 },
    );

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      let last = 0;
      try {
        const ideas = await suggestIdeas(parsed.data, {
          signal: req.signal,
          onProgress: (chars) => {
            if (chars - last >= 100) {
              last = chars;
              send({ type: "progress", chars });
            }
          },
        });
        send({ type: "done", ideas });
      } catch (err) {
        if (!(err instanceof EngineError)) console.error("[ideas/suggest]", err);
        send({
          type: "error",
          message: err instanceof EngineError ? err.message : "Something went wrong suggesting ideas. Try again.",
        });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
