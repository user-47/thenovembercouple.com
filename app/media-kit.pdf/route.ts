import { MEDIA_KIT_FILENAME, renderMediaKit } from "@/lib/media-kit/pdf";
import { siteUrl } from "@/lib/server/email";

export const runtime = "nodejs";
// Built at deploy time from content/media-kit.json; redeploying after an edit refreshes it.
export const dynamic = "force-static";

/** The public media kit download linked from /work-with-us. It leaves out the email address. */
export async function GET() {
  const pdf = await renderMediaKit({ siteUrl: siteUrl() });
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${MEDIA_KIT_FILENAME}"` },
  });
}
