import { ImageResponse } from "next/og";
import { LightMark } from "@/lib/design/icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen icon: the light TNC mark on espresso (iOS rounds the corners). */
export default function AppleIcon() {
  return new ImageResponse(<LightMark size={180} shape="square" />, size);
}
