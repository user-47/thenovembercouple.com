import { Cormorant_Garamond, DM_Sans, Fraunces, Montserrat, Playfair_Display } from "next/font/google";
import localFont from "next/font/local";

/**
 * Extra heading typefaces for the studio's font sets (lib/studio/fonts.ts). Loaded only in the
 * admin, so the public site keeps just the two brand fonts from app/fonts.ts.
 */
export const fraunces = Fraunces({ variable: "--font-studio-fraunces", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const cormorant = Cormorant_Garamond({ variable: "--font-studio-cormorant", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const dmSansHeavy = DM_Sans({ variable: "--font-studio-dmsans", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const montserrat = Montserrat({ variable: "--font-studio-montserrat", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
export const playfair = Playfair_Display({ variable: "--font-studio-playfair", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });

/**
 * DM Serif Display only exists in Regular. Declaring the one file for weights 400–700 means
 * headings drawn at 600/700 use its real letterforms instead of a smeared fake bold.
 * Latin subset from Google Fonts, SIL Open Font License.
 */
export const dmSerif = localFont({
  variable: "--font-studio-dmserif",
  src: [{ path: "./fonts/dm-serif-display-latin-400.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
});

export const studioFontVars = [fraunces, cormorant, dmSansHeavy, montserrat, playfair, dmSerif].map((f) => f.variable).join(" ");
