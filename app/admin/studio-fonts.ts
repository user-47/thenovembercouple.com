import localFont from "next/font/local";

/**
 * Extra heading typefaces for the studio's font sets (lib/studio/fonts.ts). Loaded only in the
 * admin, so the public site keeps just the two brand fonts from app/fonts.ts.
 *
 * They're bundled here (latin subset, variable weight 500–700, from Google Fonts, all under the
 * SIL Open Font License) instead of fetched with next/font/google: Google sometimes answers a
 * build with font URLs next/font can't parse, which fails the whole deploy.
 * (next/font needs every option written out literally, hence the repetition.)
 */
export const fraunces = localFont({ variable: "--font-studio-fraunces", src: [{ path: "./fonts/fraunces-latin-500-700.woff2", weight: "500 700", style: "normal" }], display: "swap" });
export const cormorant = localFont({ variable: "--font-studio-cormorant", src: [{ path: "./fonts/cormorant-garamond-latin-500-700.woff2", weight: "500 700", style: "normal" }], display: "swap" });
export const dmSansHeavy = localFont({ variable: "--font-studio-dmsans", src: [{ path: "./fonts/dm-sans-latin-500-700.woff2", weight: "500 700", style: "normal" }], display: "swap" });
export const montserrat = localFont({ variable: "--font-studio-montserrat", src: [{ path: "./fonts/montserrat-latin-500-700.woff2", weight: "500 700", style: "normal" }], display: "swap" });
export const playfair = localFont({ variable: "--font-studio-playfair", src: [{ path: "./fonts/playfair-display-latin-500-700.woff2", weight: "500 700", style: "normal" }], display: "swap" });
/** DM Serif Display only has a Regular; declaring it for 400–700 stops a smeared fake bold. */
export const dmSerif = localFont({ variable: "--font-studio-dmserif", src: [{ path: "./fonts/dm-serif-display-latin-400.woff2", weight: "400 700", style: "normal" }], display: "swap" });

export const studioFontVars = [fraunces, cormorant, dmSansHeavy, montserrat, playfair, dmSerif].map((f) => f.variable).join(" ");
