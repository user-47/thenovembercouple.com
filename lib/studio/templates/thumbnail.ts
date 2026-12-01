import { COLORS, accentRule, light, shade, cover, drawLines, emblem, emptySlot, fit, glass, measureLines, snapshot, stack, textWidth, type Assets, type Photo } from "../draw";
import { safeBand, type Format, type FormatId } from "../formats";

export interface ThumbnailDraft {
  photo: Photo | null;
  layout: "left" | "bottom" | "split";
  panel: "espresso" | "ivory";
  eyebrow: string;
  title: string;
  subtitle: string;
  shade: number;
  emblem: boolean;
  accent: boolean;
}

export const thumbnailFormats: FormatId[] = ["youtube", "post", "story", "pin", "square"];

export const thumbnailDefaults: ThumbnailDraft = {
  photo: { src: "/images/library/img-1472.jpg", x: 0.5, y: 0.3, zoom: 1 },
  layout: "left",
  panel: "espresso",
  eyebrow: "Japan",
  title: "Two weeks in Japan with kids",
  subtitle: "Everything we booked, and when",
  shade: 0.85,
  emblem: true,
  accent: true,
};

export function renderThumbnail(ctx: CanvasRenderingContext2D, f: Format, d: ThumbnailDraft, a: Assets): string[] {
  const { w: W, h: H } = f;
  const warnings: string[] = [];
  const landscape = W > H;
  const k = Math.min(W, H) / 720; // 1 on YouTube
  const pad = 64 * k;
  const band = safeBand(f);
  const img = d.photo ? a.images.get(d.photo.src) : undefined;
  const ivoryPanel = d.layout === "split" && d.panel === "ivory";

  // Photo region
  let photoRect = { x: 0, y: 0, w: W, h: H };
  // Split/portrait: the photo fills the frame and the panel is laid over its lower part.
  if (d.layout === "split" && landscape) photoRect = { x: W * 0.36, y: 0, w: W * 0.64, h: H };
  if (img && d.photo) cover(ctx, img, photoRect.x, photoRect.y, photoRect.w, photoRect.h, d.photo);
  else {
    emptySlot(ctx, photoRect.x, photoRect.y, photoRect.w, photoRect.h);
    warnings.push("Add a photo.");
  }

  /**
   * Shading sized to the text: full strength behind every line (so long titles stay readable),
   * fading out beyond it. The live contrast check warns if the slider is set too low.
   */
  const shadeBehind = (top: number, right: number) => {
    const s = d.shade;
    if (d.layout === "left") {
      const r = Math.min(0.95, right / W);
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, shade(s));
      g.addColorStop(r, shade(s * 0.8));
      g.addColorStop(Math.min(1, r + 0.25), shade(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (!landscape) {
        ctx.fillStyle = shade(s * 0.35);
        ctx.fillRect(0, 0, W, H);
      }
    } else if (d.layout === "bottom") {
      const t = top / H;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(Math.max(0, t - 0.22), shade(0));
      g.addColorStop(Math.max(0, t - 0.02), shade(s * 0.8));
      g.addColorStop(1, shade(s));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  };
  let backdrop: HTMLCanvasElement | undefined;

  /** Split panel (sized to the text on portrait formats), emblem vignette, then the glass backdrop. */
  const finishBackground = (panelTop: number) => {
    if (d.layout === "split") {
      ctx.save();
      ctx.beginPath();
      if (landscape) {
        ctx.moveTo(0, 0);
        ctx.lineTo(W * 0.46, 0);
        ctx.lineTo(W * 0.38, H);
        ctx.lineTo(0, H);
        ctx.closePath();
      } else {
        ctx.roundRect(0, panelTop, W, H - panelTop + 60 * k, [56 * k, 56 * k, 0, 0]);
      }
      ctx.fillStyle = d.panel === "ivory" ? COLORS.ivory : COLORS.espresso;
      ctx.shadowColor = shade(0.4);
      ctx.shadowBlur = 40 * k;
      ctx.fill();
      ctx.restore();
    }
    // Soft top vignette so the emblem reads on bright skies
    if (d.emblem) {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.25);
      g.addColorStop(0, shade(0.35));
      g.addColorStop(1, shade(0));
      ctx.fillStyle = g;
      ctx.fillRect(photoRect.x, 0, photoRect.w, Math.min(H * 0.25, d.layout === "split" && !landscape ? panelTop : H));
    }
    backdrop = snapshot(ctx);
  };

  // Text column
  const maxW = d.layout === "split" ? (landscape ? W * 0.36 - pad * 1.2 : W - pad * 2) : d.layout === "left" && landscape ? W * 0.5 : W - pad * 2;
  const text = ivoryPanel ? COLORS.espresso : COLORS.white;
  const soft = ivoryPanel ? shade(0.78) : light(0.88);

  const chipStyle = { weight: 600, family: a.sans, track: 0.16, upper: true };
  const chipSize = 19 * k;
  const chipH = 46 * k;
  const chip = d.eyebrow.trim()
    ? {
        h: chipH,
        draw(y: number) {
          const w = textWidth(ctx, d.eyebrow, chipStyle, chipSize) + 40 * k;
          if (ivoryPanel) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, w, chipH, chipH / 2);
            ctx.lineWidth = 2 * k;
            ctx.strokeStyle = shade(0.55);
            ctx.stroke();
            ctx.restore();
          } else glass(ctx, x, y, w, chipH, chipH / 2, "dark", backdrop);
          drawLines(ctx, { lines: [d.eyebrow], size: chipSize, lineHeight: 1, style: chipStyle }, x + 20 * k, y + (chipH - chipSize) / 2 + 1, text);
        },
      }
    : null;

  const titleFit = fit(ctx, d.title || " ", {
    weight: 700,
    family: a.display,
    upper: true,
    track: -0.01,
    max: (landscape ? 100 : 118) * k * (d.layout === "split" ? (landscape ? 0.8 : 0.72) : 1),
    min: 44 * k,
    maxW,
    maxLines: landscape || d.layout === "split" ? 3 : 4,
  });
  const title = { lines: titleFit.lines, size: titleFit.size, lineHeight: 0.95, style: { weight: 700, family: a.display, upper: true, track: -0.01 } };
  const titleBlock = d.title.trim()
    ? { h: title.size * (1 + (title.lines.length - 1) * 0.95), draw: (y: number) => drawLines(ctx, title, x, y, text) }
    : null;
  if (titleFit.overflow) warnings.push("Title is too long for this format — shorten it.");
  if (d.title.trim().split(/\s+/).length > 6) warnings.push("Titles over 6 words are hard to read at thumbnail size.");

  const rule = d.accent ? { h: 6 * k, draw: (y: number) => accentRule(ctx, x, y, 72 * k, 6 * k) } : null;
  const sub = measureLines(ctx, d.subtitle, { weight: 500, family: a.display }, (landscape ? 30 : 38) * k, maxW, 1.2, 2);
  const subBlock = sub.lines.length ? { h: sub.size * (1 + (sub.lines.length - 1) * 1.2), draw: (y: number) => drawLines(ctx, sub, x, y, soft) } : null;
  if (sub.overflow) warnings.push("Subtitle is cut off — keep it to one or two short lines.");

  const block = stack([chip, titleBlock, rule, subBlock], 22 * k);

  const x = pad;
  let y: number;
  let panelTop = H;
  if (d.layout === "left") y = Math.max(band.top, (H - block.h) / 2);
  else if (d.layout === "bottom") y = band.bottom - block.h;
  else if (landscape) y = (H - block.h) / 2;
  else {
    // Panel starts at 58% of the height, or higher if the text needs the room.
    y = Math.min(H * 0.58 + pad * 0.9, band.bottom - block.h);
    panelTop = y - pad * 0.9;
    if (panelTop < H * 0.4) warnings.push("Text takes over most of the photo — shorten the title or subtitle.");
  }
  if (y < band.top) warnings.push("Text runs into the top of the frame.");
  const widest = Math.max(
    d.eyebrow.trim() ? textWidth(ctx, d.eyebrow, chipStyle, chipSize) + 40 * k : 0,
    ...title.lines.map((l) => textWidth(ctx, l, title.style, title.size)),
    ...sub.lines.map((l) => textWidth(ctx, l, sub.style, sub.size)),
  );
  shadeBehind(y, x + widest + pad * 0.5);
  finishBackground(panelTop);
  block.draw(y);

  // YouTube duration badge check
  if (f.id === "youtube" && d.layout === "bottom" && y + block.h > H - 70 && x + maxW > W - 160) {
    warnings.push("Text may sit under YouTube's duration badge (bottom right).");
  }

  if (d.emblem) {
    const size = (landscape ? 104 : 132) * k * (f.id === "story" ? 0.8 : 1);
    const ey = f.id === "story" ? 270 : pad * 0.6;
    emblem(ctx, a, "light", W - size - pad * 0.6, ey, size);
  }
  return warnings;
}
