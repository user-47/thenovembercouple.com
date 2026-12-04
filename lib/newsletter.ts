/**
 * Newsletter content, shared by the studio (browser) and the email renderer (server).
 *
 * The body is plain text with a little formatting:
 *   ## Heading
 *   - bullet (every line of the paragraph starts with "- ")
 *   **bold**   [link text](https://…)
 * A blank line starts a new paragraph.
 */

export interface NewsletterDraft {
  subject: string;
  /** Shown after the subject in most inboxes. */
  preheader: string;
  body: string;
  /** A photo-library path (/images/library/…), or null. */
  image: string | null;
  imageAlt: string;
  buttonLabel: string;
  buttonUrl: string;
}

export const emptyDraft: NewsletterDraft = {
  subject: "",
  preheader: "",
  body: "",
  image: null,
  imageAlt: "",
  buttonLabel: "",
  buttonUrl: "",
};

export type Inline = { t: "text"; v: string } | { t: "bold"; v: string } | { t: "link"; v: string; href: string };
export type Block = { t: "h"; v: Inline[] } | { t: "p"; lines: Inline[][] } | { t: "ul"; items: Inline[][] };

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g;

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > last) out.push({ t: "text", v: s.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: "bold", v: m[1] });
    else out.push({ t: "link", v: m[2], href: m[3] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: "text", v: s.slice(last) });
  return out;
}

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    // Headings stand alone; any lines after one form a paragraph.
    while (lines[0]?.startsWith("## ")) blocks.push({ t: "h", v: parseInline(lines.shift()!.slice(3)) });
    if (!lines.length) continue;
    if (lines.every((l) => /^[-•*]\s+/.test(l))) blocks.push({ t: "ul", items: lines.map((l) => parseInline(l.replace(/^[-•*]\s+/, ""))) });
    else blocks.push({ t: "p", lines: lines.map(parseInline) });
  }
  return blocks;
}

/** Problems that should stop a send (tests are always allowed). */
export function draftProblems(d: NewsletterDraft): string[] {
  const p: string[] = [];
  if (!d.subject.trim()) p.push("Add a subject.");
  if (!d.body.trim()) p.push("Write the email.");
  if (d.buttonLabel.trim() && !/^https?:\/\//.test(d.buttonUrl.trim())) p.push("The button needs a link starting with https://.");
  return p;
}

/** Validates and trims a draft coming from the browser. */
export function cleanDraft(raw: unknown): NewsletterDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof r[k] === "string" ? (r[k] as string).slice(0, max) : "");
  const image = typeof r.image === "string" && /^\/images\/[\w./-]+$/.test(r.image) ? r.image : null;
  return {
    subject: str("subject", 150),
    preheader: str("preheader", 200),
    body: str("body", 20000),
    image,
    imageAlt: str("imageAlt", 200),
    buttonLabel: str("buttonLabel", 40),
    buttonUrl: str("buttonUrl", 500),
  };
}
