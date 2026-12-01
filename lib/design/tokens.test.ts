import { describe, expect, it } from "vitest";
import { contrast, glass, minTextAlpha, over, palette, role, scrim } from "./tokens";

/**
 * Contrast rules for the design system (WCAG 2.1 AA: 4.5:1 for normal text, 3:1 for large text).
 * If you change a colour in tokens.ts and one of these fails, the new colour isn't safe for that use.
 */
const AA = 4.5;
const lightSurfaces = { ivory: palette.ivory, paper: palette.paper, white: palette.white, taupe: palette.taupe };

describe("design tokens: text on light surfaces", () => {
  for (const [name, bg] of Object.entries(lightSurfaces)) {
    it(`text, muted and accent text pass AA on ${name}`, () => {
      expect(contrast(role.text, bg)).toBeGreaterThanOrEqual(AA);
      expect(contrast(role.textMuted, bg)).toBeGreaterThanOrEqual(AA);
      expect(contrast(role.textAccent, bg)).toBeGreaterThanOrEqual(AA);
    });
  }

  it("faded text at the minimum opacity still passes on ivory and paper", () => {
    for (const bg of [palette.ivory, palette.paper, palette.white]) {
      expect(contrast(over(palette.espresso, minTextAlpha.onLight, bg), bg)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("status colours are readable", () => {
    expect(contrast(palette.alert, palette.ivory)).toBeGreaterThanOrEqual(AA);
    expect(contrast(palette.ok, palette.ivory)).toBeGreaterThanOrEqual(AA);
    expect(contrast(palette.paper, palette.ok)).toBeGreaterThanOrEqual(AA);
  });
});

describe("design tokens: text on dark", () => {
  it("white, faded white and champagne pass on espresso", () => {
    expect(contrast(role.onDark, role.dark)).toBeGreaterThanOrEqual(AA);
    expect(contrast(over(palette.white, minTextAlpha.onDark, palette.espresso), palette.espresso)).toBeGreaterThanOrEqual(AA);
    expect(contrast(role.onDarkAccent, role.dark)).toBeGreaterThanOrEqual(AA);
  });

  it("buttons: paper on espresso, espresso on champagne gloss (every stop)", () => {
    expect(contrast(palette.paper, palette.espresso)).toBeGreaterThanOrEqual(AA);
    for (const c of [palette.champagneHi, palette.champagne, palette.champagneLo]) expect(contrast(palette.espresso, c)).toBeGreaterThanOrEqual(AA);
  });
});

describe("design tokens: text on photos", () => {
  // Worst case: pure white sky behind the shading.
  const brightest = palette.white;

  it("the text scrim keeps white text at AA on a white photo", () => {
    expect(contrast(palette.white, over(palette.espresso, scrim.behindText, brightest))).toBeGreaterThanOrEqual(AA);
  });

  it("the flat wash keeps white text at AA (studio cards on photos)", () => {
    expect(contrast(palette.white, over(palette.espresso, scrim.wash, brightest))).toBeGreaterThanOrEqual(AA);
  });

  it("smoked glass chips keep white text at AA on a white photo", () => {
    expect(contrast(palette.white, over(glass.dark.tint, glass.dark.tintAlpha, brightest))).toBeGreaterThanOrEqual(AA);
  });

  it("the header shade keeps white nav text at AA on a white photo", () => {
    expect(contrast(palette.white, over(palette.espresso, scrim.header, brightest))).toBeGreaterThanOrEqual(AA);
  });
});
