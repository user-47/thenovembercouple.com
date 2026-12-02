import type { ActivityLink } from "./schema";

/**
 * Affiliate partners. Links in content carry the plain partner URL; the /go route
 * adds the tracking ID from env so IDs never live in content files.
 *
 * Most partners take the ID as a query parameter. Klook instead wraps the page in its own
 * redirect (the format its dashboard generates):
 *   https://affiliate.klook.com/redirect?aid=<id>&k_site=<encoded klook.com URL>
 */
export const partners: Record<string, { name: string; env: string; param?: string; wrap?: (url: string, id: string) => string }> = {
  klook: {
    name: "Klook",
    env: "AFFILIATE_KLOOK_AID",
    wrap: (url, id) => `https://affiliate.klook.com/redirect?aid=${encodeURIComponent(id)}&k_site=${encodeURIComponent(url)}`,
  },
  getyourguide: { name: "GetYourGuide", param: "partner_id", env: "AFFILIATE_GYG_PARTNER_ID" },
  viator: { name: "Viator", param: "pid", env: "AFFILIATE_VIATOR_PID" },
};

export function withAffiliate(url: string, partner?: string, env: Record<string, string | undefined> = process.env): string {
  if (!partner) return url;
  const p = partners[partner];
  const id = p ? env[p.env] : undefined;
  if (!p || !id) return url;
  if (p.wrap) return p.wrap(url, id);
  const u = new URL(url);
  if (p.param) u.searchParams.set(p.param, id);
  return u.toString();
}

/** Internal tracked URL for an activity link. */
export function goHref(destination: string, activity: string, index: number) {
  return `/go/${destination}/${activity}/${index}`;
}

/** Affiliate links first (the primary "Book" button), official links after. Keeps each link's index for goHref. */
export function orderedLinks(links: ActivityLink[]) {
  return links
    .map((link, index) => ({ link, index }))
    .sort((a, b) => Number(b.link.kind === "affiliate") - Number(a.link.kind === "affiliate"));
}

export function linkLabel(link: ActivityLink) {
  return link.kind === "affiliate" ? `Book on ${link.label}` : link.label;
}
