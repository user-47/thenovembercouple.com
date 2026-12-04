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

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
