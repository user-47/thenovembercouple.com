import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/server/supabase";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), website: z.string().nullish() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ ok: true });

  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "Sign-ups open soon. Follow us on Instagram in the meantime." }, { status: 503 });

  const { email } = parsed.data;
  // Single opt-in: submitting the form is the consent. confirmed_at records when they gave it.
  const now = new Date().toISOString();
  const { data: existing } = await supabase.from("subscribers").select("*").eq("email", email).maybeSingle();
  const alreadyIn = existing?.newsletter_opt_in && existing.confirmed_at && !existing.unsubscribed_at;
  const res = existing
    ? await supabase
        .from("subscribers")
        .update({ newsletter_opt_in: true, unsubscribed_at: null, confirmed: true, confirmed_at: alreadyIn ? existing.confirmed_at : now })
        .eq("id", existing.id)
    : await supabase.from("subscribers").insert({ email, newsletter_opt_in: true, confirmed: true, confirmed_at: now });
  if (res.error) {
    console.error("[subscribe]", res.error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
