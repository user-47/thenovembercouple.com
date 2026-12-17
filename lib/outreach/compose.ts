import type { MessageKind } from "./schema";

/**
 * Builds the email that actually goes out: the reviewed body plus a footer written by code, never
 * by the AI, carrying what Canada's anti-spam law (CASL) requires in every commercial message:
 * who is sending, a mailing address, and a working way to opt out.
 */

export const SENDER_NAMES = "Olumide & Tosin";

export interface FooterInfo {
  siteUrl: string;
  mailingAddress: string;
  optoutUrl: string;
}

export function footerText(f: FooterInfo): string {
  const site = f.siteUrl.replace(/^https?:\/\//, "");
  return [
    "--",
    `${SENDER_NAMES} · The November Couple`,
    `${site}/work-with-us · Instagram @thenovembercouple`,
    f.mailingAddress,
    "",
    `Not a fit right now? Reply "no thanks", or opt out of emails from us here: ${f.optoutUrl}`,
  ].join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Plain-text paragraphs to simple, client-safe HTML. */
function paragraphs(text: string): string {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function composeEmail(body: string, f: FooterInfo): { text: string; html: string } {
  const text = `${body.trim()}\n\n${footerText(f)}\n`;
  const site = f.siteUrl.replace(/^https?:\/\//, "");
  const html = `<!doctype html><html><body style="margin:0;padding:0"><div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#211A16;max-width:600px">${paragraphs(body)}<div style="margin-top:22px;padding-top:12px;border-top:1px solid #DDD1C1;font-size:12px;line-height:1.6;color:#5C4E43">${esc(SENDER_NAMES)} · The November Couple<br><a href="${esc(f.siteUrl)}/work-with-us" style="color:#6B523E">${esc(site)}/work-with-us</a> · Instagram @thenovembercouple<br>${esc(f.mailingAddress).replace(/\n/g, "<br>")}<br><br>Not a fit right now? Reply &ldquo;no thanks&rdquo;, or <a href="${esc(f.optoutUrl)}" style="color:#6B523E">opt out of emails from us</a>.</div></div></body></html>`;
  return { text, html };
}

/** Follow-ups reply in the intro's thread. */
export const followUpSubject = (introSubject: string) => (/^re:/i.test(introSubject) ? introSubject : `Re: ${introSubject}`);

/** Days after the intro is sent. */
export const FOLLOW_UP_DAYS: Record<Exclude<MessageKind, "intro">, number> = { followup1: 5, followup2: 12 };

/**
 * When a follow-up is due: the given number of days after the intro, moved off the weekend to
 * the Monday (UTC), at the same time of day the intro went out.
 */
export function followUpDue(introSentAt: Date, kind: Exclude<MessageKind, "intro">): Date {
  const d = new Date(introSentAt.getTime() + FOLLOW_UP_DAYS[kind] * 86_400_000);
  const day = d.getUTCDay();
  if (day === 6) d.setUTCDate(d.getUTCDate() + 2);
  else if (day === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

export const DEFAULT_DAILY_LIMIT = 15;

export function dailyLimit(): number {
  const n = Number(process.env.OUTREACH_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_DAILY_LIMIT;
}

/** Start of the current day in UTC: the daily cap counts sends since then. */
export const startOfUtcDay = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
