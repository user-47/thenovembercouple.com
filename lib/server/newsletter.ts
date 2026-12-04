import "server-only";
import { render } from "@react-email/components";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NewsletterEmail } from "@/emails/templates";
import { library } from "@/lib/studio/library";
import { parseBody, type NewsletterDraft } from "@/lib/newsletter";
import { siteUrl } from "./email";

/** Stands in for each subscriber's unsubscribe token, so the email is rendered once per batch. */
export const TOKEN = "__UNSUBSCRIBE_TOKEN__";

/**
 * Postal address printed at the bottom of every newsletter, from the MAILING_ADDRESS env var
 * (kept out of the code). Canada's anti-spam law (CASL) requires one in commercial email, so
 * newsletters can't go to the list without it; test sends still work.
 */
export const mailingAddress = () => (process.env.MAILING_ADDRESS ?? "").trim();

export const unsubscribeUrl = (token: string) => `${siteUrl()}/api/unsubscribe?token=${token}`;

/** Renders the newsletter to HTML and plain text, with TOKEN where the unsubscribe token goes. */
export async function renderNewsletter(d: NewsletterDraft) {
  const base = siteUrl();
  const photo = d.image ? library.find((p) => p.src === d.image) : undefined;
  const email = NewsletterEmail({
    siteUrl: base,
    subject: d.subject.trim() || "Your subject line",
    preheader: d.preheader.trim(),
    blocks: parseBody(d.body),
    image: d.image,
    imageAlt: d.imageAlt || photo?.alt || "",
    button: d.buttonLabel.trim() && d.buttonUrl.trim() ? { label: d.buttonLabel.trim(), url: d.buttonUrl.trim() } : null,
    unsubscribeUrl: unsubscribeUrl(TOKEN),
    mailingAddress: mailingAddress(),
  });
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { html, text };
}

/** Subscribers who should get the newsletter: confirmed, opted in and not unsubscribed. */
export function audience(supabase: SupabaseClient, columns: string, opts?: { count?: "exact"; head?: boolean }) {
  return supabase.from("subscribers").select(columns, opts).eq("confirmed", true).eq("newsletter_opt_in", true).is("unsubscribed_at", null);
}

/** Supabase errors that mean supabase/newsletters.sql hasn't been run yet. */
export const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === "42P01" || e.code === "PGRST205" || /newsletters/.test(e.message ?? "")));

export const SETUP_MESSAGE = "The newsletter table isn't set up yet. Run supabase/newsletters.sql in the Supabase SQL editor, then reload.";

export const draftColumns = "id, subject, preheader, body, image, image_alt, button_label, button_url, status, sent_count, created_at, updated_at, sent_at";

export interface NewsletterRow {
  id: string;
  subject: string;
  preheader: string | null;
  body: string;
  image: string | null;
  image_alt: string | null;
  button_label: string | null;
  button_url: string | null;
  status: "draft" | "sending" | "sent";
  sent_count: number;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
}

export const toDraft = (r: NewsletterRow): NewsletterDraft => ({
  subject: r.subject,
  preheader: r.preheader ?? "",
  body: r.body,
  image: r.image,
  imageAlt: r.image_alt ?? "",
  buttonLabel: r.button_label ?? "",
  buttonUrl: r.button_url ?? "",
});

export const toRow = (d: NewsletterDraft) => ({
  subject: d.subject,
  preheader: d.preheader || null,
  body: d.body,
  image: d.image,
  image_alt: d.imageAlt || null,
  button_label: d.buttonLabel || null,
  button_url: d.buttonUrl || null,
});
