import { NextResponse } from "next/server";
import { db } from "@/lib/server/supabase";

/** Everyone in the subscribers table (tokens left out), newest first. */
export async function GET() {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  const rows: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("subscribers")
      .select("id, email, confirmed, newsletter_opt_in, unsubscribed_at, confirmed_at, created_at")
      .order("created_at", { ascending: false })
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return NextResponse.json({ subscribers: rows });
}
