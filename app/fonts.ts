import { DM_Sans, Outfit } from "next/font/google";

/**
 * The two brand typefaces. To change a font, swap the import here; everything else (site, studio
 * canvases, emails' web fallback) refers to the CSS variables --font-display-face / --font-body-face.
 */
export const displayFont = Outfit({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const bodyFont = DM_Sans({
  variable: "--font-body-face",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});
