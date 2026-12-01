import { ImageResponse } from "next/og";
import { LightMark } from "@/lib/design/icon";

/** Favicons (PNG): the light TNC mark, generated from the design tokens at build time. */
export function generateImageMetadata() {
  return [32, 192].map((n) => ({ id: String(n), size: { width: n, height: n }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string> | string }) {
  const n = Number(await id);
  return new ImageResponse(<LightMark size={n} shape="disc" />, { width: n, height: n });
}
