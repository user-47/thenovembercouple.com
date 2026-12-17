import { z } from "zod";

/** The kinds of brands the outreach tool looks for. */
export const CATEGORIES = [
  { id: "family", label: "Family & kids", hint: "Kids' products, strollers, car seats, family-friendly stays and attractions" },
  { id: "travel", label: "Travel", hint: "Hotels, resorts, tours, airlines, luggage and travel gear" },
  { id: "food", label: "Food", hint: "Restaurants, food and snack brands, kitchen products" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const LEAD_STATUSES = ["suggested", "ready", "sent", "replied", "declined", "bounced", "skipped", "opted_out"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const MESSAGE_KINDS = ["intro", "followup1", "followup2"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

/** What the research step hands back for one brand (the input of the submit_brand tool). */
export const BrandFindingSchema = z
  .object({
    name: z.string().describe("The brand's name as it presents itself."),
    website: z.string().describe("The brand's main website, e.g. https://www.example.com"),
    whyFit: z.string().describe("Two or three sentences: why this brand fits The November Couple's audience and content, specifically."),
    hook: z.string().describe("One concrete, current thing to mention in the email: a recent launch, campaign, new location or product, with when it happened."),
    pitchService: z.string().describe("The title of the one service from the media kit that suits this brand best, copied exactly."),
    contactEmail: z.string().describe("A partnerships, influencer, PR, press or marketing email address the brand publishes on its own website. Empty string if none was found."),
    contactName: z.string().describe("The person's name if the page names one for that address, else empty string."),
    contactRole: z.string().describe("What the address is for, as the page describes it, e.g. 'Partnerships', 'Media inquiries'. Empty if unknown."),
    contactSourceUrl: z.string().describe("The exact URL of the page where contactEmail is published. Empty string if no address was found."),
  })
  .strict();

export type BrandFinding = z.infer<typeof BrandFindingSchema>;

/** The drafting step's output: the intro and two follow-ups. */
export const DraftSchema = z.object({
  intro: z.object({
    subject: z.string().describe("Subject line, under 60 characters, specific to this brand. No clickbait, no ALL CAPS, no emoji."),
    body: z.string().describe("Plain-text email body, 90–150 words, starting with the greeting and ending with the sign-off 'Olumide & Tosin'. No footer, no links, no signature block."),
  }),
  followup1: z.object({
    body: z.string().describe("First follow-up, 40–70 words, sent 5 days later in the same thread. Adds one new reason or idea; doesn't guilt-trip. Ends with 'Olumide & Tosin'."),
  }),
  followup2: z.object({
    body: z.string().describe("Last follow-up, 30–50 words, sent a week after that. A polite close-the-loop note that makes it easy to say 'not now'. Ends with 'Olumide & Tosin'."),
  }),
});

export type Draft = z.infer<typeof DraftSchema>;

/** A brand lead row as the studio sees it. */
export interface Lead {
  id: string;
  name: string;
  domain: string;
  website: string;
  category: CategoryId;
  why_fit: string;
  hook: string;
  pitch_service: string;
  contact_email: string | null;
  contact_name: string | null;
  contact_role: string | null;
  contact_source_url: string | null;
  contact_verified: boolean;
  verify_note: string | null;
  status: LeadStatus;
  notes: string | null;
  optout_token: string;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OutreachMessage {
  id: string;
  lead_id: string;
  kind: MessageKind;
  subject: string;
  body: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled" | "failed";
  send_after: string | null;
  message_id: string | null;
  sent_to: string | null;
  sent_at: string | null;
  error: string | null;
  updated_at: string;
}

export type LeadWithMessages = Lead & { messages: OutreachMessage[] };

/** "https://www.Example.com/path" → "example.com". Returns null for anything that isn't an http(s) URL. */
export function domainOf(url: string): string | null {
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
export const isEmail = (s: string) => EMAIL_RE.test(s.trim());
export const normEmail = (s: string) => s.trim().toLowerCase();
