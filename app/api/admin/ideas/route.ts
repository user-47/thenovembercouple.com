import { z } from "zod";
import { EngineError, engineProvider, generatePack } from "@/lib/engine/generate";
import { FORMAT_IDS } from "@/lib/engine/schema";

// Signed-in studio users only (middleware.ts guards /api/admin).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({
  idea: z.string().trim().min(3, "Write the idea first.").max(2000),
  notes: z.string().trim().max(4000).optional(),
  formats: z.array(z.enum(FORMAT_IDS)).min(1, "Pick at least one format."),
});

/**
 * Generates a content pack. The response streams newline-delimited JSON so the page can show
 * progress and the connection stays alive during long generations:
 *   {"type":"progress","chars":1234}  …  {"type":"done","pack":{…}}  or  {"type":"error","message":"…"}
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  if (!engineProvider()) return Response.json({ error: "Add OPENROUTER_API_KEY to the environment (in Netlify and .env.local) to use the idea engine." }, { status: 503 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      let last = 0;
      try {
        const pack = await generatePack(parsed.data, {
          signal: req.signal,
          onProgress: (chars) => {
            if (chars - last >= 200) {
              last = chars;
              send({ type: "progress", chars });
            }
          },
        });
        send({ type: "done", pack });
      } catch (err) {
        if (!(err instanceof EngineError)) console.error("[ideas]", err);
        send({ type: "error", message: err instanceof EngineError ? err.message : "Something went wrong generating this idea. Try again." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
