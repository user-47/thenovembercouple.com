import "server-only";
import type { ReactElement } from "react";
import { render } from "@react-email/components";
import { Resend } from "resend";

let resend: Resend | null = null;

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  react: ReactElement;
  replyTo?: string;
  headers?: Record<string, string>;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] would send "${opts.subject}" to ${opts.to}`);
    return false;
  }
  resend ??= new Resend(key);
  try {
    // Render here rather than passing `react`: Resend's own rendering needs @react-email/render,
    // which isn't installed, and fails with "render is not a function".
    const [html, text] = await Promise.all([render(opts.react), render(opts.react, { plainText: true })]);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM ?? "The November Couple <hello@thenovembercouple.com>",
      to: opts.to,
      subject: opts.subject,
      html,
      text,
      replyTo: opts.replyTo,
      headers: opts.headers,
    });
    if (error) {
      console.error("[email] send failed", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}

export interface BatchEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

/**
 * Sends up to 100 emails in one Resend request. The idempotency key makes a retried batch
 * a no-op on Resend's side, so a resumed send can't email anyone twice.
 */
export async function sendBatch(emails: BatchEmail[], idempotencyKey: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Email isn't set up (RESEND_API_KEY is missing)." };
  resend ??= new Resend(key);
  const from = process.env.EMAIL_FROM ?? "The November Couple <hello@thenovembercouple.com>";
  try {
    const { error } = await resend.batch.send(
      emails.map((e) => ({ from, ...e })),
      { idempotencyKey },
    );
    if (error) {
      console.error("[email] batch failed", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] batch failed", err);
    return { ok: false, error: (err as Error).message };
  }
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
