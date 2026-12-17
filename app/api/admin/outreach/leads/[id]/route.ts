import { z } from "zod";
import { MESSAGE_KINDS } from "@/lib/outreach/schema";
import { errorResponse } from "@/lib/server/api-error";
import { deleteLead, editMessages, updateLead } from "@/lib/server/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const Patch = z.object({
  contact_email: z.string().trim().max(200).optional(),
  contact_name: z.string().trim().max(200).optional(),
  contact_role: z.string().trim().max(200).optional(),
  contact_source_url: z.string().trim().max(2000).optional(),
  notes: z.string().max(4000).optional(),
  // Statuses that only the studio sets; sending, replies and opt-outs set the others.
  status: z.enum(["ready", "skipped", "declined", "replied"]).optional(),
  confirmContact: z.boolean().optional(),
  messages: z.array(z.object({ kind: z.enum(MESSAGE_KINDS), subject: z.string().max(300).optional(), body: z.string().max(8000).optional() })).optional(),
});

/** Edits a lead's contact, notes or status, and/or the text of messages that haven't gone out. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  try {
    const { messages, ...edit } = parsed.data;
    if (messages?.length) await editMessages(id, messages);
    return Response.json({ lead: await updateLead(id, edit) });
  } catch (err) {
    return errorResponse(err, "outreach:patch");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    await deleteLead(id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "outreach:delete");
  }
}
