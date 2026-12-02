import type { MetadataRoute } from "next";
import { pillars } from "@/content/pillars";
import { site } from "@/content/site";
import { getComingSoonTrips, getLiveDestinations } from "@/lib/destinations";
import { getAllPosts } from "@/lib/journal";

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${site.url}${p}`;
  const pages = ["", "/trips", "/journal", "/about", "/work-with-us", "/contact", ...pillars.map((p) => `/${p.slug}`)].map((p) => ({ url: u(p) }));
  const trips = getLiveDestinations().flatMap(({ destination: d, activities }) => [
    { url: u(`/trips/${d.slug}`) },
    { url: u(`/trips/${d.slug}/planner`) },
    ...(d.essentials.length ? [{ url: u(`/trips/${d.slug}/essentials`) }] : []),
    ...activities.map((a) => ({ url: u(`/trips/${d.slug}/${a.slug}`), lastModified: a.lastVerified })),
  ]);
  // Coming-soon trips have a short page with their FAQ.
  const soon = getComingSoonTrips().map(({ destination: d }) => ({ url: u(`/trips/${d.slug}`) }));
  const posts = getAllPosts().map((p) => ({ url: u(`/journal/${p.slug}`), lastModified: p.date }));
  return [...pages, ...trips, ...soon, ...posts];
}
