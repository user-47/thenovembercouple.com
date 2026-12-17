import "server-only";
import { randomUUID } from "node:crypto";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import { parseReferences, type IncomingMail } from "@/lib/outreach/replies";

/**
 * Brand outreach mail, sent from the Zoho mailbox (hello@…) so it comes from a real inbox and
 * replies land there. SMTP sends; IMAP reads the inbox for replies and bounces.
 *
 * Zoho's servers depend on the account's data centre and plan: domain (organization) accounts use
 * smtppro/imappro, and the domain ends .com, .eu, .in, .com.au, .jp or zohocloud.ca. Check
 * Zoho Mail → Settings → Mail Accounts → IMAP/SMTP for the right ones.
 */
const env = () => ({
  // The mailbox that signs in (SMTP and IMAP)…
  user: process.env.OUTREACH_EMAIL_USER ?? "",
  // …and the address emails come from: an alias of that mailbox (e.g. hello@ on admin@), or the same.
  from: process.env.OUTREACH_FROM_ADDRESS || process.env.OUTREACH_EMAIL_USER || "",
  pass: process.env.OUTREACH_EMAIL_PASSWORD ?? "",
  smtpHost: process.env.ZOHO_SMTP_HOST || "smtppro.zoho.com",
  imapHost: process.env.ZOHO_IMAP_HOST || "imappro.zoho.com",
  fromName: process.env.OUTREACH_FROM_NAME || "The November Couple",
  saveToSent: process.env.OUTREACH_SAVE_TO_SENT === "1",
});

export const mailboxConfigured = () => {
  const e = env();
  return Boolean(e.user && e.pass);
};

export const outreachAddress = () => env().from;

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  inReplyTo?: string;
  references?: string[];
  headers?: Record<string, string>;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
}

/** Sends one email and returns its Message-ID (saved so follow-ups thread and replies match). */
export async function sendMail(mail: OutgoingMail): Promise<{ messageId: string }> {
  const e = env();
  if (!e.user || !e.pass) throw new Error("The outreach mailbox isn't set up (OUTREACH_EMAIL_USER and OUTREACH_EMAIL_PASSWORD).");
  const domain = e.from.split("@")[1] ?? "localhost";
  const messageId = `<${randomUUID()}@${domain}>`;

  // Build the message once, so the copy saved to Sent is byte-for-byte what was sent.
  const composer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  const built = await composer.sendMail({
    from: { name: e.fromName, address: e.from },
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    messageId,
    inReplyTo: mail.inReplyTo,
    references: mail.references,
    headers: mail.headers,
    attachments: mail.attachments,
  });
  const raw = built.message as Buffer;

  const smtp = nodemailer.createTransport({
    host: e.smtpHost,
    port: 465,
    secure: true,
    auth: { user: e.user, pass: e.pass },
    connectionTimeout: 15_000,
    socketTimeout: 30_000,
  });
  try {
    await smtp.sendMail({ envelope: { from: e.from, to: [mail.to] }, raw });
  } finally {
    smtp.close();
  }

  if (e.saveToSent) {
    // Some Zoho setups don't file SMTP sends in Sent; keep a copy there so the inbox shows the thread.
    await withImap(async (imap) => {
      const boxes = await imap.list();
      const sent = boxes.find((b) => b.specialUse === "\\Sent")?.path ?? "Sent";
      await imap.append(sent, raw, ["\\Seen"]);
    }).catch((err) => console.error("[zoho] couldn't save to Sent", err));
  }
  return { messageId };
}

async function withImap<T>(fn: (imap: ImapFlow) => Promise<T>): Promise<T> {
  const e = env();
  const imap = new ImapFlow({ host: e.imapHost, port: 993, secure: true, auth: { user: e.user, pass: e.pass }, logger: false });
  await imap.connect();
  try {
    return await fn(imap);
  } finally {
    await imap.logout().catch(() => {});
  }
}

export interface InboxScan {
  mail: (IncomingMail & { uid: number })[];
  uidValidity: string;
  lastUid: number;
}

/**
 * Reads inbox messages that arrived after `afterUid` (or, on the first run or when the mailbox
 * was rebuilt, from the last 21 days). Bounces also get the start of their raw source, which
 * quotes the original Message-ID.
 */
export async function scanInbox(state: { uidValidity?: string; afterUid?: number }): Promise<InboxScan> {
  return withImap(async (imap) => {
    const lock = await imap.getMailboxLock("INBOX");
    try {
      const box = imap.mailbox;
      const uidValidity = box && typeof box === "object" ? String(box.uidValidity) : "";
      const fresh = !state.afterUid || state.uidValidity !== uidValidity;
      const after = fresh ? 0 : state.afterUid!;
      const uids = fresh ? await imap.search({ since: new Date(Date.now() - 21 * 86_400_000) }, { uid: true }) : await imap.search({ uid: `${after + 1}:*` }, { uid: true });
      const list = (uids || []).filter((u) => u > after).sort((a, b) => a - b);

      const mail: InboxScan["mail"] = [];
      if (list.length) {
        for await (const msg of imap.fetch(list.join(","), { uid: true, envelope: true, headers: ["references"] }, { uid: true })) {
          const from = msg.envelope?.from?.[0]?.address ?? "";
          const refs = msg.headers?.toString("utf8").replace(/^references:\s*/i, "").replace(/\r?\n\s+/g, " ");
          mail.push({ uid: msg.uid, from, inReplyTo: msg.envelope?.inReplyTo, references: parseReferences(refs) });
        }
        for (const m of mail) {
          if (!/^(mailer-daemon|postmaster|mail-daemon|bounces?)@/i.test(m.from)) continue;
          const full = await imap.fetchOne(String(m.uid), { source: { maxLength: 80_000 } }, { uid: true });
          if (full && full.source) m.raw = full.source.toString("utf8");
        }
      }
      const lastUid = Math.max(after, ...list, 0);
      return { mail, uidValidity, lastUid };
    } finally {
      lock.release();
    }
  });
}
