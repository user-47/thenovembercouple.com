import { lightMarkSvg } from "@/lib/design/icon";

export const dynamic = "force-static";

/** Vector favicon for browsers that support SVG icons; built from the design tokens. */
export function GET() {
  return new Response(lightMarkSvg(), { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
}
