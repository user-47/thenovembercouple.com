import { COLORS, drawLines, glass, mediaKey, onLight, snapshot, textWidth, type Assets, type Photo, type Theme } from "../draw";
import { FORMATS, type Format } from "../formats";
import { giveawayDefaults, renderGiveaway, type GiveawayDraft } from "./giveaway";
import { questionDefaults, renderQuestion, type QuestionDraft } from "./question";
import { endDefaults, photoDefaults, renderEnd, renderPhoto, renderText, textDefaults, type EndDraft, type PhotoDraft, type TextDraft } from "./slides";
import { renderThumbnail, thumbnailDefaults, type ThumbnailDraft } from "./thumbnail";

export type Slide =
  | { id: string; kind: "cover"; d: ThumbnailDraft }
  | { id: string; kind: "text"; d: TextDraft }
  | { id: string; kind: "photo"; d: PhotoDraft }
  | { id: string; kind: "question"; d: QuestionDraft }
  | { id: string; kind: "giveaway"; d: GiveawayDraft }
  | { id: string; kind: "end"; d: EndDraft };

export type SlideKind = Slide["kind"];

export interface CarouselDraft {
  name: string;
  format: "post" | "square";
  /** One look for every card slide (covers and photo slides always use their photo). */
  theme: Theme;
  numbers: boolean;
  swipe: boolean;
  handle: string;
  slides: Slide[];
  active: number;
}

export const MAX_SLIDES = 20; // Instagram's limit

export const SLIDE_KINDS: { kind: SlideKind; label: string; hint: string }[] = [
  { kind: "cover", label: "Cover", hint: "Photo with a big title" },
  { kind: "text", label: "Text", hint: "A tip, step or list" },
  { kind: "photo", label: "Photo", hint: "One full photo" },
  { kind: "question", label: "Question", hint: "Ask, poll, this or that, answer" },
  { kind: "giveaway", label: "Giveaway", hint: "Prize and how to enter" },
  { kind: "end", label: "End", hint: "Save, share, follow" },
];

export const newId = () => Math.random().toString(36).slice(2, 10);

const coverDefaults: ThumbnailDraft = { ...thumbnailDefaults, layout: "bottom", eyebrow: "Carousel", title: "Your carousel title", subtitle: "One line on what’s inside" };

export function makeSlide(kind: SlideKind): Slide {
  const id = newId();
  switch (kind) {
    case "cover":
      return { id, kind, d: { ...coverDefaults } };
    case "text":
      return { id, kind, d: { ...textDefaults } };
    case "photo":
      return { id, kind, d: { ...photoDefaults } };
    case "question":
      return { id, kind, d: { ...questionDefaults, variant: "answer", eyebrow: "You asked", question: "Write the question here", answer: "Write your answer here." } };
    case "giveaway":
      return { id, kind, d: { ...giveawayDefaults } };
    case "end":
      return { id, kind, d: { ...endDefaults } };
  }
}

export const PRESETS: { id: string; label: string; build: () => Pick<CarouselDraft, "name" | "slides"> }[] = [
  {
    id: "qa",
    label: "Q&A",
    build: () => ({
      name: "Q&A",
      slides: [
        { id: newId(), kind: "cover", d: { ...coverDefaults, eyebrow: "Q&A", title: "You asked, we answered", subtitle: "Your most-asked questions" } },
        makeSlide("question"),
        makeSlide("question"),
        makeSlide("question"),
        makeSlide("end"),
      ],
    }),
  },
  {
    id: "tips",
    label: "Tips list",
    build: () => ({
      name: "Tips",
      slides: [
        { id: newId(), kind: "cover", d: { ...coverDefaults, eyebrow: "Save this", title: "Your tips title", subtitle: "Short line on what they’ll learn" } },
        ...[1, 2, 3].map((n) => ({ id: newId(), kind: "text" as const, d: { ...textDefaults, eyebrow: `Tip 0${n}` } })),
        makeSlide("end"),
      ],
    }),
  },
  {
    id: "giveaway",
    label: "Giveaway",
    build: () => ({
      name: "Giveaway",
      slides: [
        makeSlide("giveaway"),
        { id: newId(), kind: "photo", d: { ...photoDefaults, photo: { src: "/images/library/img-1163.jpg", x: 0.5, y: 0.5, zoom: 1 }, label: "The prize", caption: "" } },
        { id: newId(), kind: "text", d: { ...textDefaults, eyebrow: "The rules", heading: "How the giveaway works", body: "- Write each rule on its own line\n- Say when it ends and who can enter\n- Explain how the winner is chosen and contacted" } },
        { id: newId(), kind: "end", d: { ...endDefaults, headline: "Good luck", body: "Winner announced in our stories. Follow @thenovembercouple so you don't miss it.", cta: "Tag a friend" } },
      ],
    }),
  },
  {
    id: "thisorthat",
    label: "This or that",
    build: () => ({
      name: "This or that",
      slides: [
        ...[1, 2, 3].map((): Slide => ({ id: newId(), kind: "question", d: { ...questionDefaults, variant: "thisorthat", eyebrow: "This or that", question: "" } })),
        makeSlide("end"),
      ],
    }),
  },
];

export const carouselDefaults: CarouselDraft = {
  format: "post",
  theme: "espresso",
  numbers: true,
  swipe: true,
  handle: "@thenovembercouple",
  ...PRESETS[0].build(),
  active: 0,
};

/** Format with room kept at the bottom for the slide number. */
export function carouselFormat(c: Pick<CarouselDraft, "format" | "numbers" | "swipe">): Format {
  const f = FORMATS[c.format];
  return c.numbers || c.swipe ? { ...f, insetBottom: Math.round(56 * (f.w / 1080)) } : f;
}

/**
 * With the "Photo" background, card slides without their own photo borrow the carousel's first
 * photo. Videos aren't borrowed, so one video doesn't turn every slide into a video.
 */
function fallbackPhoto(c: CarouselDraft): Photo | null {
  for (const s of c.slides) if ("photo" in s.d && s.d.photo && !s.d.photo.video) return s.d.photo;
  return null;
}

const bg = (own: Photo | null, c: CarouselDraft) => (c.theme === "photo" ? (own ?? fallbackPhoto(c)) : own);
const key = (p: Photo | null | undefined) => (p ? mediaKey(p) : undefined);

/** The photo or video behind the slide's text, as drawn. */
function backgroundOf(s: Slide, c: CarouselDraft): Photo | null {
  return s.kind === "cover" || s.kind === "photo" ? s.d.photo : bg(s.d.photo, c);
}

/** The slide's background video, if it has one: such slides export as MP4. */
export function slideVideo(s: Slide, c: CarouselDraft): Photo | null {
  const p = backgroundOf(s, c);
  return p?.video ? p : null;
}

export function slidePhotos(s: Slide, c: CarouselDraft): (string | undefined)[] {
  const main = key(backgroundOf(s, c));
  switch (s.kind) {
    case "text":
      return [main, key(s.d.inset)];
    case "question":
      return [main, ...(s.d.variant === "thisorthat" ? [key(s.d.photoA), key(s.d.photoB)] : [])];
    default:
      return [main];
  }
}

/** Draw slide `i` of the carousel, then its number / swipe hint. */
export function renderSlide(ctx: CanvasRenderingContext2D, c: CarouselDraft, i: number, a: Assets): string[] {
  const s = c.slides[i];
  if (!s) return [];
  const f = carouselFormat(c);
  let warnings: string[];
  switch (s.kind) {
    case "cover":
      warnings = renderThumbnail(ctx, f, s.d, a);
      break;
    case "photo":
      warnings = renderPhoto(ctx, f, s.d, a);
      break;
    case "text":
      warnings = renderText(ctx, f, { ...s.d, theme: c.theme, photo: bg(s.d.photo, c) }, a);
      break;
    case "end":
      warnings = renderEnd(ctx, f, { ...s.d, theme: c.theme, photo: bg(s.d.photo, c) }, a);
      break;
    case "giveaway":
      warnings = renderGiveaway(ctx, f, { ...s.d, theme: c.theme, photo: bg(s.d.photo, c) }, a);
      break;
    case "question":
      warnings = renderQuestion(ctx, f, { ...s.d, theme: c.theme, photo: bg(s.d.photo, c), footer: c.handle }, a);
      break;
  }

  const n = c.slides.length;
  const showSwipe = c.swipe && i === 0 && n > 1;
  if (showSwipe || (c.numbers && n > 1)) {
    const k = f.w / 1080;
    const light = (s.kind === "text" || s.kind === "end" || s.kind === "giveaway" || s.kind === "question") && onLight(c.theme);
    const label = showSwipe ? "Swipe" : `${i + 1} / ${n}`;
    const st = { weight: 600, family: a.sans, track: 0.08 };
    const size = 22 * k;
    const h = 46 * k;
    const arrow = showSwipe ? 34 * k : 0;
    const w = textWidth(ctx, label, st, size) + 44 * k + arrow;
    const x = (f.w - w) / 2;
    const y = f.h - Math.round(Math.min(f.w, f.h) * 0.075) - h + 10 * k;
    glass(ctx, x, y, w, h, h / 2, light ? "light" : "dark", snapshot(ctx));
    const color = light ? COLORS.espresso : COLORS.white;
    drawLines(ctx, { lines: [label], size, lineHeight: 1, style: st }, x + 22 * k, y + (h - size) / 2 + 1, color);
    if (showSwipe) {
      const ax = x + w - 22 * k - 22 * k;
      const ay = y + h / 2;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6 * k;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 22 * k, ay);
      ctx.moveTo(ax + 14 * k, ay - 8 * k);
      ctx.lineTo(ax + 22 * k, ay);
      ctx.lineTo(ax + 14 * k, ay + 8 * k);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (c.slides.length > MAX_SLIDES) warnings = [...warnings, `Instagram allows up to ${MAX_SLIDES} slides.`];
  return warnings;
}

/** Append a slide to the saved carousel draft (used by "Add to carousel" in the other tools). */
export function addToSavedCarousel(slide: Slide) {
  const key = "tnc-studio:carousel";
  let c: CarouselDraft = carouselDefaults;
  try {
    const saved = localStorage.getItem(key);
    if (saved) c = { ...carouselDefaults, ...JSON.parse(saved) };
  } catch {}
  // Insert before a closing "End" slide, if there is one.
  const last = c.slides[c.slides.length - 1];
  const at = last?.kind === "end" ? c.slides.length - 1 : c.slides.length;
  const slides = [...c.slides.slice(0, at), slide, ...c.slides.slice(at)];
  try {
    localStorage.setItem(key, JSON.stringify({ ...c, slides, active: at }));
  } catch {}
}
