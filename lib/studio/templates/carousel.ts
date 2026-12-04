import { COLORS, drawLines, glass, mediaKey, onLight, snapshot, textWidth, type Assets, type Photo, type Theme } from "../draw";
import { DEFAULT_FONT, type FontId } from "../fonts";
import { FORMATS, type Format } from "../formats";
import { giveawayDefaults, renderGiveaway, type GiveawayDraft } from "./giveaway";
import { questionDefaults, renderQuestion, type QuestionDraft } from "./question";
import { endDefaults, photoDefaults, renderEnd, renderPhoto, renderText, textDefaults, type EndDraft, type PhotoDraft, type TextDraft } from "./slides";
import { renderThumbnail, thumbnailDefaults, type ThumbnailDraft } from "./thumbnail";

/**
 * `ownTheme`: the slide uses its own background (`d.theme`: espresso, ivory, or a photo or
 * video) instead of the carousel's default. Only card slides have one.
 */
type Base = { id: string; ownTheme?: boolean };
export type Slide =
  | (Base & { kind: "cover"; d: ThumbnailDraft })
  | (Base & { kind: "text"; d: TextDraft })
  | (Base & { kind: "photo"; d: PhotoDraft })
  | (Base & { kind: "question"; d: QuestionDraft })
  | (Base & { kind: "giveaway"; d: GiveawayDraft })
  | (Base & { kind: "end"; d: EndDraft });

export type SlideKind = Slide["kind"];

export interface CarouselDraft {
  name: string;
  format: "post" | "square";
  /** Default look for card slides (covers and photo slides always use their photo). A slide can override it. */
  theme: Theme;
  /** Default font set for every slide; a slide can pick its own in its Text settings. */
  font?: FontId;
  numbers: boolean;
  swipe: boolean;
  handle: string;
  slides: Slide[];
  active: number;
}

export const MAX_SLIDES = 20; // Instagram's limit

export const SLIDE_KINDS: { kind: SlideKind; label: string; hint: string }[] = [
  { kind: "cover", label: "Cover", hint: "Photo with a big title" },
  { kind: "text", label: "Text", hint: "A headline and text, no label" },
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
      return { id, kind, d: { ...plainText } };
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

/** A text slide with no label chip: just a headline and text. */
const plainText: TextDraft = { ...textDefaults, eyebrow: "", heading: "Your headline", body: "Your text. Start a line with - for a bullet point." };

export const PRESETS: { id: string; label: string; build: () => Pick<CarouselDraft, "name" | "slides"> }[] = [
  {
    // No Q&A, tips or end slide: a cover and plain slides to build from.
    id: "blank",
    label: "Blank",
    build: () => ({
      name: "Carousel",
      slides: [
        { id: newId(), kind: "cover", d: { ...coverDefaults, eyebrow: "", title: "Your title", subtitle: "" } },
        { id: newId(), kind: "text", d: { ...plainText } },
        { id: newId(), kind: "text", d: { ...plainText } },
      ],
    }),
  },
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

/** The background a card slide actually uses: its own, or the carousel's default. */
export function slideTheme(s: Slide, c: CarouselDraft): Theme {
  return s.kind !== "cover" && s.kind !== "photo" && s.ownTheme ? s.d.theme : c.theme;
}

/** Slides whose background can be set per slide. */
export const hasCardBackground = (s: Slide) => s.kind !== "cover" && s.kind !== "photo";

const key = (p: Photo | null | undefined) => (p ? mediaKey(p) : undefined);

/** The photo or video behind the slide's text, as drawn (null on plain backgrounds). */
function backgroundOf(s: Slide, c: CarouselDraft): Photo | null {
  if (s.kind === "cover" || s.kind === "photo") return s.d.photo;
  if (slideTheme(s, c) !== "photo") return null;
  // A slide set to "Photo" on its own needs its own photo; the default look can borrow the first one.
  return s.ownTheme ? s.d.photo : (s.d.photo ?? fallbackPhoto(c));
}

/**
 * Every video on the slide, main one first (the background, else the first other one). Slides
 * with any video export as MP4; the main video sets the length and supplies the sound.
 */
export function slideVideos(s: Slide, c: CarouselDraft): Photo[] {
  const all: (Photo | null | undefined)[] = [backgroundOf(s, c)];
  if (s.kind === "text") all.push(s.d.inset);
  if (s.kind === "question" && s.d.variant === "thisorthat") all.push(s.d.photoA, s.d.photoB);
  return all.filter((p): p is Photo => Boolean(p?.video));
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
  const raw = c.slides[i];
  if (!raw) return [];
  // Slides without their own typeface use the carousel's.
  const s = { ...raw, d: { ...raw.d, textLayout: { ...raw.d.textLayout, font: raw.d.textLayout?.font ?? c.font ?? DEFAULT_FONT } } } as Slide;
  const f = carouselFormat(c);
  const theme = slideTheme(s, c);
  let warnings: string[];
  switch (s.kind) {
    case "cover":
      warnings = renderThumbnail(ctx, f, s.d, a);
      break;
    case "photo":
      warnings = renderPhoto(ctx, f, s.d, a);
      break;
    case "text":
      warnings = renderText(ctx, f, { ...s.d, theme, photo: backgroundOf(s, c) }, a);
      break;
    case "end":
      warnings = renderEnd(ctx, f, { ...s.d, theme, photo: backgroundOf(s, c) }, a);
      break;
    case "giveaway":
      warnings = renderGiveaway(ctx, f, { ...s.d, theme, photo: backgroundOf(s, c) }, a);
      break;
    case "question":
      warnings = renderQuestion(ctx, f, { ...s.d, theme, photo: backgroundOf(s, c), footer: c.handle }, a);
      break;
  }
  if (hasCardBackground(s) && theme === "photo" && !backgroundOf(s, c)) warnings = [...warnings, "Add a photo or video for this slide's background."];

  const n = c.slides.length;
  const showSwipe = c.swipe && i === 0 && n > 1;
  if (showSwipe || (c.numbers && n > 1)) {
    const k = f.w / 1080;
    const light = hasCardBackground(s) && onLight(theme);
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
