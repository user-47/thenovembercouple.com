/**
 * Works out which brand an incoming email belongs to, and whether it's a reply or a bounce.
 * Pure, so it's tested without a mailbox; lib/server/zoho.ts feeds it what it reads over IMAP.
 */

export interface IncomingMail {
  from: string;
  inReplyTo?: string;
  references?: string[];
  /** The first part of the raw message (headers and the start of the body), used for bounces. */
  raw?: string;
}

export interface KnownMail {
  /** Sent Message-ID → lead id. */
  byMessageId: Map<string, string>;
  /** Contact address → lead id. */
  byEmail: Map<string, string>;
  /** Brand domain (and contact domain) → lead id. */
  byDomain: Map<string, string>;
}

export type Match = { leadId: string; kind: "reply" | "bounce" } | null;

const BOUNCE_FROM = /^(mailer-daemon|postmaster|mail-daemon|bounce[s]?)@/i;

/** "<a@b>" and "a@b" compare equal. */
export const normId = (id: string) => id.trim().replace(/^<|>$/g, "").toLowerCase();

export function parseReferences(header: string | undefined): string[] {
  return header ? (header.match(/<[^>]+>/g) ?? []).map(normId) : [];
}

/** Shared mailbox domains: a reply from one of these says nothing about which brand it is. */
const FREE_MAIL = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "yahoo.com", "yahoo.ca", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "zoho.com", "shaw.ca", "telus.net", "rogers.com", "sympatico.ca"]);

/** Builds the lookup maps from sent leads and the Message-IDs sent to them. */
export function buildKnown(leads: { id: string; domain: string; contact_email: string | null }[], sent: { lead_id: string; message_id: string | null }[]): KnownMail {
  const known: KnownMail = { byMessageId: new Map(), byEmail: new Map(), byDomain: new Map() };
  for (const m of sent) if (m.message_id) known.byMessageId.set(normId(m.message_id), m.lead_id);
  for (const l of leads) {
    if (!FREE_MAIL.has(l.domain)) known.byDomain.set(l.domain, l.id);
    if (!l.contact_email) continue;
    const email = l.contact_email.toLowerCase();
    known.byEmail.set(email, l.id);
    const d = email.split("@")[1];
    if (d && !FREE_MAIL.has(d) && !known.byDomain.has(d)) known.byDomain.set(d, l.id);
  }
  return known;
}

export function matchIncoming(mail: IncomingMail, known: KnownMail): Match {
  const from = mail.from.trim().toLowerCase();

  if (BOUNCE_FROM.test(from)) {
    // A bounce quotes the original headers, including the Message-ID we sent.
    const raw = (mail.raw ?? "").toLowerCase();
    for (const [id, leadId] of known.byMessageId) if (raw.includes(id)) return { leadId, kind: "bounce" };
    return null;
  }

  for (const id of [mail.inReplyTo, ...(mail.references ?? [])]) {
    if (!id) continue;
    const leadId = known.byMessageId.get(normId(id));
    if (leadId) return { leadId, kind: "reply" };
  }

  const byEmail = known.byEmail.get(from);
  if (byEmail) return { leadId: byEmail, kind: "reply" };

  // Someone else at the brand answered (a colleague, or a forward).
  const domain = from.split("@")[1]?.replace(/^www\./, "");
  if (domain) {
    const leadId = known.byDomain.get(domain);
    if (leadId) return { leadId, kind: "reply" };
  }
  return null;
}
