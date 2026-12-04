import { Cormorant_Garamond, DM_Sans, Fraunces } from "next/font/google";

/**
 * Extra heading typefaces for the studio's font sets (lib/studio/fonts.ts). Loaded only in the
 * admin, so the public site keeps just the two brand fonts from app/fonts.ts.
 */
export const fraunces = Fraunces({ variable: "--font-studio-fraunces", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const cormorant = Cormorant_Garamond({ variable: "--font-studio-cormorant", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const dmSansHeavy = DM_Sans({ variable: "--font-studio-dmsans", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });

export const studioFontVars = [fraunces.variable, cormorant.variable, dmSansHeavy.variable].join(" ");
