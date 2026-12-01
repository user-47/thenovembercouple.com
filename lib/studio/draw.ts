/**
 * Canvas toolkit for the studio. Templates draw straight onto a <canvas>, so the preview
 * and the exported PNG are the same pixels. Brand values mirror app/globals.css and BRAND.md.
 */
export const COLORS = {
  espresso: "#211A16",
  ivory: "#F3EDE3",
  paper: "#F9F6F0",
  taupe: "#D9CBB9",
  champagne: "#C7AD8C",
  champagneHi: "#ECDCC2",
  champagneLo: "#A98D6B",
  bronze: "#9B8064",
  white: "#FFFFFF",
};

export type Theme = "photo" | "espresso" | "ivory";

/** A photo placed in a frame: focal point (0–1) and zoom (1 = just covers). */
export interface Photo {
  src: string;
  x: number;
  y: number;
  zoom: number;
}

export interface Assets {
  display: string;
  sans: string;
  images: Map<string, HTMLImageElement>;
  emblemLight: HTMLImageElement;
  emblemDark: HTMLImageElement;
}

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  if (!cache.has(src)) {
    cache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = () => {
          cache.delete(src);
          reject(new Error(`Couldn't load ${src}`));
        };
        img.src = src;
      }),
    );
  }
  return cache.get(src)!;
}

/** SVGs without width/height don't draw reliably everywhere; give them an intrinsic size. */
async function loadSvg(src: string, size = 400): Promise<HTMLImageElement> {
  const key = `svg:${src}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(src)
        .then((r) => r.text())
        .then((t) => loadImage(URL.createObjectURL(new Blob([t.replace("<svg ", `<svg width="${size}" height="${size}" `)], { type: "image/svg+xml" })))),
    );
  }
  return cache.get(key)!;
}

export async function loadAssets(srcs: (string | undefined | null)[]): Promise<Assets> {
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-outfit").trim() || "Outfit, sans-serif";
  const sans = css.getPropertyValue("--font-dm-sans").trim() || "'DM Sans', sans-serif";
  await Promise.all(
    [`700 80px ${display}`, `600 80px ${display}`, `500 80px ${display}`, `400 40px ${sans}`, `500 40px ${sans}`, `600 40px ${sans}`].map((f) =>
      document.fonts.load(f).catch(() => null),
    ),
  );
  const unique = [...new Set(srcs.filter((s): s is string => Boolean(s)))];
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(unique.map(async (s) => images.set(s, await loadImage(s).catch(() => null as never))));
  const [emblemLight, emblemDark] = await Promise.all([loadSvg("/brand/tnc-emblem-light.svg"), loadSvg("/brand/tnc-emblem.svg")]);
  return { display, sans, images, emblemLight, emblemDark };
}

export const font = (weight: number, size: number, family: string) => `${weight} ${Math.round(size)}px ${family}`;

export function tracking(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

const supportsFilter = () => typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;

/** Draw an image to cover a rectangle, honouring focal point and zoom (like object-position). */
export function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, p: Pick<Photo, "x" | "y" | "zoom">) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * Math.max(1, p.zoom);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) * p.x, y + (h - dh) * p.y, dw, dh);
  ctx.restore();
}

/** Split text into lines that fit maxW (respects manual line breaks). */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW || !line) line = test;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

export interface TextStyle {
  weight: number;
  family: string;
  /** Letter-spacing in em. */
  track?: number;
  upper?: boolean;
}

/** Largest size between max and min at which the text fits in maxLines lines of maxW. */
export function fit(ctx: CanvasRenderingContext2D, raw: string, st: TextStyle & { max: number; min: number; maxW: number; maxLines: number }) {
  const text = st.upper ? raw.toUpperCase() : raw;
  let size = st.max;
  for (;;) {
    ctx.font = font(st.weight, size, st.family);
    tracking(ctx, (st.track ?? 0) * size);
    const lines = wrap(ctx, text, st.maxW);
    const fits = lines.length <= st.maxLines && lines.every((l) => ctx.measureText(l).width <= st.maxW);
    if (fits || size <= st.min) {
      tracking(ctx, 0);
      return { size, lines: fits ? lines : lines.slice(0, st.maxLines), overflow: !fits };
    }
    size = Math.max(st.min, size - Math.max(1, size * 0.04));
  }
}

export interface Lines {
  lines: string[];
  size: number;
  lineHeight: number;
  style: TextStyle;
}

export const linesHeight = (l: Lines) => (l.lines.length ? l.size * (1 + (l.lines.length - 1) * l.lineHeight) : 0);

/** Draw lines with their top at y. fill may be a colour or gradient. */
export function drawLines(ctx: CanvasRenderingContext2D, l: Lines, x: number, y: number, fill: string | CanvasGradient, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = font(l.style.weight, l.size, l.style.family);
  tracking(ctx, (l.style.track ?? 0) * l.size);
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillStyle = fill;
  l.lines.forEach((line, i) => ctx.fillText(l.style.upper ? line.toUpperCase() : line, x, y + i * l.size * l.lineHeight));
  ctx.restore();
}

/** Measure wrapped text at a fixed size. */
export function measureLines(ctx: CanvasRenderingContext2D, text: string, style: TextStyle, size: number, maxW: number, lineHeight: number, maxLines = 99): Lines & { overflow: boolean } {
  ctx.font = font(style.weight, size, style.family);
  tracking(ctx, (style.track ?? 0) * size);
  const all = text.trim() ? wrap(ctx, style.upper ? text.toUpperCase() : text, maxW) : [];
  tracking(ctx, 0);
  return { lines: all.slice(0, maxLines), size, lineHeight, style, overflow: all.length > maxLines };
}

export function textWidth(ctx: CanvasRenderingContext2D, text: string, style: TextStyle, size: number) {
  ctx.font = font(style.weight, size, style.family);
  tracking(ctx, (style.track ?? 0) * size);
  const w = ctx.measureText(style.upper ? text.toUpperCase() : text).width;
  tracking(ctx, 0);
  return w;
}

/** Champagne gloss: vertical gradient for pills, numbers and poster text. */
export function gloss(ctx: CanvasRenderingContext2D, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, COLORS.champagneHi);
  g.addColorStop(0.55, COLORS.champagne);
  g.addColorStop(1, COLORS.champagneLo);
  return g;
}

export function accentRule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, COLORS.champagneHi);
  g.addColorStop(0.5, COLORS.champagne);
  g.addColorStop(1, COLORS.bronze);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
}

/** Copy of the canvas so far, used as the backdrop that glass panels blur. */
export function snapshot(ctx: CanvasRenderingContext2D) {
  const c = document.createElement("canvas");
  c.width = ctx.canvas.width;
  c.height = ctx.canvas.height;
  c.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
  return c;
}

/** Frosted glass panel. "dark" sits on photos/espresso, "light" on ivory. */
export function glass(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, tone: "dark" | "light", backdrop?: HTMLCanvasElement) {
  const s = ctx.canvas.width / 1080;
  ctx.save();
  if (tone === "light") {
    ctx.shadowColor = "rgba(33,26,22,0.22)";
    ctx.shadowBlur = 50 * s;
    ctx.shadowOffsetY = 18 * s;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = tone === "dark" ? "rgba(255,255,255,0.12)" : "rgba(249,246,240,0.82)";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  if (backdrop && tone === "dark" && supportsFilter()) {
    ctx.filter = `blur(${Math.round(22 * s)}px)`;
    ctx.drawImage(backdrop, 0, 0);
    ctx.filter = "none";
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x, y, w, h);
  }
  const sheen = ctx.createLinearGradient(0, y, 0, y + h * 0.5);
  sheen.addColorStop(0, tone === "dark" ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.7)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  ctx.lineWidth = Math.max(1.5, 2 * s);
  ctx.strokeStyle = tone === "dark" ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.95)";
  ctx.stroke();
  ctx.restore();
}

/** Pill with champagne gloss and a white top highlight. */
export function glossPill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.shadowColor = "rgba(155,128,100,0.55)";
  ctx.shadowBlur = h * 0.5;
  ctx.shadowOffsetY = h * 0.18;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = gloss(ctx, y, y + h);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, h / 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.stroke();
  ctx.restore();
}

export function emblem(ctx: CanvasRenderingContext2D, a: Assets, tone: "light" | "dark", x: number, y: number, size: number) {
  ctx.drawImage(tone === "light" ? a.emblemLight : a.emblemDark, x, y, size, size);
}

/** Full-canvas background for a theme. Photo themes get an espresso wash for legibility. */
export function background(ctx: CanvasRenderingContext2D, W: number, H: number, theme: Theme, photo: Photo | null, a: Assets, wash = 0.55) {
  const img = photo ? a.images.get(photo.src) : undefined;
  if (theme === "photo" && img && photo) {
    cover(ctx, img, 0, 0, W, H, photo);
    ctx.fillStyle = `rgba(33,26,22,${wash})`;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
    g.addColorStop(0, "rgba(33,26,22,0)");
    g.addColorStop(1, "rgba(33,26,22,0.6)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (theme === "ivory") {
    ctx.fillStyle = COLORS.ivory;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, Math.max(W, H) * 0.9);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(217,203,185,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  ctx.fillStyle = COLORS.espresso;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.8, H * 0.05, 0, W * 0.8, H * 0.05, Math.max(W, H) * 0.85);
  g.addColorStop(0, "rgba(199,173,140,0.32)");
  g.addColorStop(0.55, "rgba(155,128,100,0.08)");
  g.addColorStop(1, "rgba(33,26,22,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export const onLight = (theme: Theme) => theme === "ivory";
export const ink = (theme: Theme, alpha = 1) => (onLight(theme) ? `rgba(33,26,22,${alpha})` : `rgba(255,255,255,${alpha})`);

/** Placeholder fill when a photo slot is empty. */
export function emptySlot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "#E6DCCD");
  g.addColorStop(1, "#CDB99D");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Vertical stack of measured blocks: returns total height and a draw(y) function. */
export interface Block {
  h: number;
  draw: (y: number) => void;
}

export function stack(items: (Block | false | null | undefined | "" | 0)[], gap: number) {
  const blocks = items.filter((b): b is Block => Boolean(b) && (b as Block).h > 0);
  const h = blocks.reduce((t, b) => t + b.h, 0) + gap * Math.max(0, blocks.length - 1);
  return {
    h,
    draw(y: number) {
      let cy = y;
      for (const b of blocks) {
        b.draw(cy);
        cy += b.h + gap;
      }
    },
  };
}
