/**
 * The studio's font sets: a heading typeface paired with DM Sans for body text. "Signature" is
 * the brand pairing from BRAND.md and the default everywhere; the others are for variety in
 * social graphics only (the website itself stays on the brand fonts).
 * Each `display`/`body` is a CSS variable holding the loaded family (app/fonts.ts, app/admin/studio-fonts.ts).
 */
export type FontId = "signature" | "editorial" | "elegant" | "clean" | "modern" | "classic" | "statement";

export const FONT_SETS: { id: FontId; label: string; hint: string; display: string; body: string }[] = [
  { id: "signature", label: "Signature", hint: "Outfit, the brand font", display: "--font-display-face", body: "--font-body-face" },
  { id: "editorial", label: "Editorial", hint: "Fraunces serif", display: "--font-studio-fraunces", body: "--font-body-face" },
  { id: "elegant", label: "Elegant", hint: "Cormorant Garamond", display: "--font-studio-cormorant", body: "--font-body-face" },
  { id: "clean", label: "Clean", hint: "DM Sans throughout", display: "--font-studio-dmsans", body: "--font-body-face" },
  { id: "modern", label: "Modern", hint: "Montserrat", display: "--font-studio-montserrat", body: "--font-body-face" },
  { id: "classic", label: "Classic", hint: "Playfair Display", display: "--font-studio-playfair", body: "--font-body-face" },
  { id: "statement", label: "Statement", hint: "DM Serif Display", display: "--font-studio-dmserif", body: "--font-body-face" },
];

export const DEFAULT_FONT: FontId = "signature";
export const isFontId = (v: unknown): v is FontId => FONT_SETS.some((f) => f.id === v);
