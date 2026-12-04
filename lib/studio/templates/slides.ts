import {
  COLORS,
  accentRule,
  background,
  cover,
  drawLines,
  emblem,
  emptySlot,
  fit,
  glass,
  glossPill,
  gloss,
  ink,
  measureLines,
  media,
  shade,
  SCRIM,
  onLight,
  placeY,
  bandWarning,
  resolveLayout,
  resolveLogo,
  placeLogo,
  withFont,
  snapshot,
  stack,
  textWidth,
  type Assets,
  type Block,
  type Photo,
  type TextLayout,
  type LogoLayout,
  type Theme,
} from "../draw";
import { safeBand, type Format } from "../formats";

/* ───────── Text slide: a tip, a step, a list ───────── */

export interface TextDraft {
  theme: Theme;
  photo: Photo | null; // background when the theme is "photo"
  inset: Photo | null; // optional rounded photo above the text
  eyebrow: string;
  heading: string;
  body: string; // lines starting with "- " become bullets
  textLayout?: TextLayout;
  /** Text slides have no logo unless it's switched on here. */
  logo?: LogoLayout;
}

export const textDefaults: TextDraft = {
  theme: "espresso",
  photo: null,
  inset: null,
  eyebrow: "Tip 01",
  heading: "Write the tip as a short headline",
  body: "Explain it in a sentence or two.\n- Or use bullet points\n- One idea per line",
};

export function renderText(ctx: CanvasRenderingContext2D, f: Format, d: TextDraft, a: Assets): string[] {
  const { w: W, h: H } = f;
  const L = resolveLayout(d.textLayout, { position: "middle" });
  a = withFont(a, d.textLayout?.font);
  const k0 = W / 1080;
  const k = k0 * L.size; // text and its spacing
  const pad = 84 * k0;
  const center = L.align === "center";
  const tx = center ? W / 2 : pad; // text anchor
  const talign = center ? "center" : "left";
  const band = safeBand(f);
  const warnings: string[] = [];
  const tone = onLight(d.theme) ? "light" : "dark";
  const maxW = W - pad * 2;
  background(ctx, W, H, d.theme, d.photo, a, 0.68);
  const backdrop = snapshot(ctx);

  const insetImg = d.inset ? media(a, d.inset) : undefined;
  const insetH = d.inset ? Math.round((band.bottom - band.top) * (H > W ? 0.4 : 0.34)) : 0;

  const chipSt = { weight: 600, family: a.sans, track: 0.16, upper: true };
  const ck = k * L.chip;
  const chip: Block | null = d.eyebrow.trim()
    ? {
        h: 52 * ck,
        draw: (y) => {
          const w = textWidth(ctx, d.eyebrow, chipSt, 20 * ck) + 44 * ck;
          const cx = center ? (W - w) / 2 : pad;
          glass(ctx, cx, y, w, 52 * ck, 26 * ck, tone, backdrop);
          drawLines(ctx, { lines: [d.eyebrow], size: 20 * ck, lineHeight: 1, style: chipSt }, cx + 22 * ck, y + 16 * ck, ink(d.theme));
        },
      }
    : null;

  const head = fit(ctx, d.heading || " ", { weight: 600, family: a.display, track: -0.02, max: (d.inset ? 60 : 72) * k, min: 40 * k, maxW, maxLines: 3 });
  const headL = { lines: head.lines, size: head.size, lineHeight: 1.08, style: { weight: 600, family: a.display, track: -0.02 } };
  if (head.overflow) warnings.push("Headline is too long. Shorten it.");

  // Body: paragraphs and bullets
  const bodySize = 34 * k;
  const items = d.body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      // Centred text can't hang bullets, so they become an inline "•".
      const bullet = !center && /^[-•*]\s+/.test(l);
      const text = center ? l.replace(/^[-•*]\s+/, "• ") : l.replace(/^[-•*]\s+/, "");
      const m = measureLines(ctx, text, { weight: 400, family: a.sans }, bodySize, bullet ? maxW - 40 * k : maxW, 1.42);
      return { bullet, m, h: m.size * (1 + (m.lines.length - 1) * 1.42) };
    });
  const bodyH = items.reduce((t, i) => t + i.h, 0) + Math.max(0, items.length - 1) * 18 * k;
  const body: Block | null = items.length
    ? {
        h: bodyH,
        draw: (y) => {
          let cy = y;
          for (const it of items) {
            if (it.bullet) {
              ctx.save();
              ctx.beginPath();
              ctx.arc(pad + 9 * k, cy + bodySize * 0.55, 8 * k, 0, Math.PI * 2);
              ctx.fillStyle = gloss(ctx, cy, cy + bodySize);
              ctx.fill();
              ctx.restore();
            }
            drawLines(ctx, it.m, it.bullet ? pad + 40 * k : tx, cy, ink(d.theme, 0.86), talign);
            cy += it.h + 18 * k;
          }
        },
      }
    : null;

  const photoBlock: Block | null = d.inset
    ? {
        h: insetH,
        draw: (y) => {
          ctx.save();
          ctx.shadowColor = shade(0.4);
          ctx.shadowBlur = 40 * k;
          ctx.shadowOffsetY = 14 * k;
          ctx.beginPath();
          ctx.roundRect(pad, y, maxW, insetH, 36 * k);
          ctx.fillStyle = COLORS.taupe;
          ctx.fill();
          ctx.restore();
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(pad, y, maxW, insetH, 36 * k);
          ctx.clip();
          if (insetImg && d.inset) cover(ctx, insetImg, pad, y, maxW, insetH, d.inset);
          else emptySlot(ctx, pad, y, maxW, insetH);
          ctx.restore();
        },
      }
    : null;

  const block = stack(
    [
      photoBlock,
      chip,
      { h: headL.size * (1 + (headL.lines.length - 1) * 1.08), draw: (y) => drawLines(ctx, headL, tx, y, ink(d.theme), talign) },
      { h: 6 * k, draw: (y) => accentRule(ctx, center ? W / 2 - 36 * k : pad, y, 72 * k, 6 * k) },
      body,
    ],
    30 * k,
  );
  const avail = band.bottom - band.top;
  const y = placeY(band, block.h, L, H);
  if (block.h > avail) warnings.push("Too much text for one slide. Split it across two, or make the text smaller.");
  else {
    const out = bandWarning(band, y, block.h);
    if (out) warnings.push(out);
  }
  block.draw(y);
  const logo = resolveLogo(d.logo, { show: false, place: "top-right" });
  // Light emblem on dark backgrounds, dark on ivory.
  if (logo.show) placeLogo(ctx, a, onLight(d.theme) ? "dark" : "light", { left: pad, right: W - pad, top: band.top * 0.7, bottom: band.bottom }, 110 * k0 * logo.size, logo.place);
  return warnings;
}

/* ───────── Photo slide: one full-bleed photo with an optional caption ───────── */

export interface PhotoDraft {
  photo: Photo | null;
  label: string;
  caption: string;
  emblem: boolean;
  textLayout?: TextLayout;
  /** Size and position of the emblem; `emblem` says whether it shows. */
  logo?: LogoLayout;
}

export const photoDefaults: PhotoDraft = {
  photo: { src: "/images/library/img-1421.jpg", x: 0.5, y: 0.5, zoom: 1 },
  label: "Kyoto",
  caption: "",
  emblem: false,
};

export function renderPhoto(ctx: CanvasRenderingContext2D, f: Format, d: PhotoDraft, a: Assets): string[] {
  const { w: W, h: H } = f;
  const L = resolveLayout(d.textLayout, { position: "bottom" });
  a = withFont(a, d.textLayout?.font);
  const k0 = W / 1080;
  const k = k0 * L.size;
  const pad = 84 * k0;
  const center = L.align === "center";
  const band = safeBand(f);
  const warnings: string[] = [];
  const img = d.photo ? media(a, d.photo) : undefined;
  if (img && d.photo) cover(ctx, img, 0, 0, W, H, d.photo);
  else {
    emptySlot(ctx, 0, 0, W, H);
    warnings.push("Add a photo.");
  }
  const hasText = d.label.trim() || d.caption.trim();
  if (hasText) {
    // Shade on the side the text sits.
    if (L.position === "middle") {
      ctx.fillStyle = shade(SCRIM.behindText * 0.75);
      ctx.fillRect(0, 0, W, H);
    } else {
      const g = L.position === "top" ? ctx.createLinearGradient(0, 0, 0, H * 0.55) : ctx.createLinearGradient(0, H, 0, H * 0.45);
      g.addColorStop(0, shade(SCRIM.behindText));
      g.addColorStop(1, shade(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }
  const backdrop = snapshot(ctx);
  const chipSt = { weight: 600, family: a.sans, track: 0.16, upper: true };
  const ck = k * L.chip;
  const cap = measureLines(ctx, d.caption, { weight: 600, family: a.display, track: -0.015 }, 50 * k, W - pad * 2, 1.12, 3);
  if (cap.overflow) warnings.push("Caption is cut off. Keep it short.");
  const block = stack(
    [
      d.label.trim() && {
        h: 52 * ck,
        draw: (y: number) => {
          const w = textWidth(ctx, d.label, chipSt, 20 * ck) + 44 * ck;
          const cx = center ? (W - w) / 2 : pad;
          glass(ctx, cx, y, w, 52 * ck, 26 * ck, "dark", backdrop);
          drawLines(ctx, { lines: [d.label], size: 20 * ck, lineHeight: 1, style: chipSt }, cx + 22 * ck, y + 16 * ck, COLORS.white);
        },
      },
      cap.lines.length > 0 && {
        h: cap.size * (1 + (cap.lines.length - 1) * 1.12),
        draw: (y: number) => drawLines(ctx, cap, center ? W / 2 : pad, y, COLORS.white, center ? "center" : "left"),
      },
    ],
    22 * k,
  );
  const y = placeY(band, block.h, L, H);
  const out = bandWarning(band, y, block.h);
  if (out && hasText) warnings.push(out);
  block.draw(y);
  const logo = resolveLogo({ ...d.logo, show: d.emblem }, { show: false, place: "top-right" });
  if (logo.show) placeLogo(ctx, a, "light", { left: pad, right: W - pad, top: band.top * 0.7, bottom: band.bottom }, 110 * k0 * logo.size, logo.place);
  return warnings;
}

/* ───────── End slide: the call to action ───────── */

export interface EndDraft {
  theme: Theme;
  photo: Photo | null;
  headline: string;
  body: string;
  cta: string;
  textLayout?: TextLayout;
  /** The emblem sits above the headline ("inline") unless moved or hidden here. */
  logo?: LogoLayout;
}

export const endDefaults: EndDraft = {
  theme: "espresso",
  photo: null,
  headline: "Save this for later",
  body: "Follow @thenovembercouple for travel, food, home and family life.",
  cta: "Share it with a friend",
};

export function renderEnd(ctx: CanvasRenderingContext2D, f: Format, d: EndDraft, a: Assets): string[] {
  const { w: W, h: H } = f;
  const L = resolveLayout(d.textLayout, { position: "middle", align: "center" });
  a = withFont(a, d.textLayout?.font);
  const k0 = W / 1080;
  const k = k0 * L.size;
  const pad = 96 * k0;
  const band = safeBand(f);
  const warnings: string[] = [];
  const light = onLight(d.theme);
  background(ctx, W, H, d.theme, d.photo, a, 0.65);
  const maxW = W - pad * 2;
  const center = L.align === "center";
  const cx = center ? W / 2 : pad;
  const talign = center ? "center" : "left";
  const logo = resolveLogo(d.logo, { show: true, place: "inline" });
  const inlineLogo = logo.show && logo.place === "inline";
  const emblemH = 200 * k * logo.size;

  const headSt = { weight: 700, family: a.display, upper: true, track: 0.005 };
  const head = fit(ctx, d.headline || " ", { ...headSt, max: 104 * k, min: 56 * k, maxW, maxLines: 3 });
  const headH = head.size * (1 + (head.lines.length - 1) * 0.95);
  const body = measureLines(ctx, d.body, { weight: 400, family: a.sans }, 36 * k, maxW * 0.9, 1.4, 4);
  if (head.overflow) warnings.push("Headline is too long.");
  if (body.overflow) warnings.push("Message is cut off. Shorten it.");
  const pillH = 84 * k;
  const ctaSt = { weight: 600, family: a.display };

  const block = stack(
    [
      inlineLogo && { h: emblemH, draw: (y: number) => emblem(ctx, a, light ? "dark" : "light", center ? cx - emblemH / 2 : cx, y, emblemH) },
      { h: headH, draw: (y) => drawLines(ctx, { lines: head.lines, size: head.size, lineHeight: 0.95, style: headSt }, cx, y, light ? COLORS.espresso : gloss(ctx, y, y + headH), talign) },
      body.lines.length > 0 && { h: body.size * (1 + (body.lines.length - 1) * 1.4), draw: (y) => drawLines(ctx, body, cx, y, ink(d.theme, 0.85), talign) },
      d.cta.trim() && {
        h: pillH,
        draw: (y) => {
          const w = textWidth(ctx, d.cta, ctaSt, 32 * k) + 80 * k;
          const px = center ? cx - w / 2 : cx;
          glossPill(ctx, px, y, w, pillH);
          drawLines(ctx, { lines: [d.cta], size: 32 * k, lineHeight: 1, style: ctaSt }, px + w / 2, y + (pillH - 32 * k) / 2 + 1, COLORS.espresso, "center");
        },
      },
    ],
    44 * k,
  );
  const y = placeY(band, block.h, L, H);
  const out = bandWarning(band, y, block.h);
  if (out) warnings.push(out);
  block.draw(y);
  if (logo.show && !inlineLogo) placeLogo(ctx, a, light ? "dark" : "light", { left: pad, right: W - pad, top: band.top, bottom: band.bottom }, 120 * k0 * logo.size, logo.place);
  return warnings;
}
