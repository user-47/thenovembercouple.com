import { lookup, resolveMx } from "node:dns/promises";
import { isIP } from "node:net";
import { isEmail, normEmail } from "./schema";

/**
 * Checks a contact the research step found, without the AI: the address must really be on
 * the page it came from (which also blocks made-up addresses) and its domain must accept mail.
 */

/** Undo the common ways sites hide an address from scrapers, so the page text can be searched. */
export function normalizePageText(html: string): string {
  return html
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&commat;/gi, "@")
    .replace(/&period;/gi, ".")
    .replace(/&amp;/gi, "&")
    .replace(/%40/g, "@")
    .replace(/\s*[[({]\s*at\s*[\])}]\s*/gi, "@")
    .replace(/\s*[[({]\s*dot\s*[\])}]\s*/gi, ".")
    .toLowerCase();
}

export function pageContainsEmail(html: string, email: string): boolean {
  return normalizePageText(html).includes(normEmail(email));
}

/** Private, loopback and link-local addresses are never fetched (the URL comes from the AI). */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

const MAX_BYTES = 3_000_000;

/** Fetches a public web page's HTML, or returns why it couldn't. */
export async function fetchPage(url: string): Promise<{ ok: true; html: string } | { ok: false; reason: string }> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { ok: false, reason: "The source link isn't a valid URL." };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, reason: "The source link isn't a web page." };
  try {
    const { address } = await lookup(u.hostname);
    if (isPrivateAddress(address)) return { ok: false, reason: "The source link points to a private address." };
  } catch {
    return { ok: false, reason: "The source site couldn't be found." };
  }

  try {
    const res = await fetch(u, {
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; StudioLinkCheck/1.0)", accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5" },
    });
    if (!res.ok || !res.body) return { ok: false, reason: `The source page answered ${res.status}.` };
    // Read at most MAX_BYTES so a huge page can't tie up the function.
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let html = "";
    let bytes = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      html += dec.decode(value, { stream: true });
      if (bytes > MAX_BYTES) {
        await reader.cancel();
        break;
      }
    }
    return { ok: true, html };
  } catch {
    return { ok: false, reason: "The source page didn't load." };
  }
}

export async function domainAcceptsMail(domain: string): Promise<boolean> {
  try {
    const mx = await resolveMx(domain);
    return mx.some((r) => r.exchange && r.exchange !== ".");
  } catch {
    return false;
  }
}

export type Verification = { verified: boolean; note: string };

/**
 * Verifies an address against its source page. `optedOut` is checked by the caller (it needs the
 * database) and passed in so this stays testable.
 */
export async function verifyContact(c: { email: string; sourceUrl: string; optedOut: boolean }): Promise<Verification> {
  const email = normEmail(c.email);
  if (!email) return { verified: false, note: "No published address was found. Add one, or use the brand's contact form." };
  if (!isEmail(email)) return { verified: false, note: "That isn't a valid email address." };
  if (c.optedOut) return { verified: false, note: "This address asked not to be contacted." };
  if (!c.sourceUrl) return { verified: false, note: "There's no source page for this address." };

  const domain = email.split("@")[1];
  const [page, mx] = await Promise.all([fetchPage(c.sourceUrl), domainAcceptsMail(domain)]);
  if (!mx) return { verified: false, note: `${domain} doesn't accept email (no mail server found).` };
  if (!page.ok) return { verified: false, note: `${page.reason} Open it yourself and confirm the address is published there.` };
  if (!pageContainsEmail(page.html, email))
    return { verified: false, note: "The address isn't on the source page (it may be added by a script). Open the page and confirm it's published there." };
  return { verified: true, note: "Found on the source page; the domain accepts email." };
}
