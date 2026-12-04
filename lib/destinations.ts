import { rawDestinations } from "@/content/destinations";
import { formatYmd } from "./dates";
import {
  activitySchema,
  destinationSchema,
  itinerarySchema,
  type Activity,
  type Destination,
  type Itinerary,
} from "./schema";

export interface DestinationBundle {
  destination: Destination;
  itinerary: Itinerary;
  activities: Activity[];
}

let cache: DestinationBundle[] | null = null;

/** Load + validate every destination. Throws at build time if content is malformed. */
export function getAllDestinations(): DestinationBundle[] {
  if (cache) return cache;
  cache = rawDestinations.map((raw) => {
    const destination = destinationSchema.parse(raw.destination);
    // Coming-soon trips may not have an itinerary or activities yet.
    const itinerary = itinerarySchema.parse(raw.itinerary ?? { summary: "", days: [] });
    const activities = activitySchema.array().parse(raw.activities ?? []);

    const slugs = new Set<string>();
    for (const a of activities) {
      if (slugs.has(a.slug)) throw new Error(`[${destination.slug}] duplicate activity slug "${a.slug}"`);
      slugs.add(a.slug);
    }
    for (const day of itinerary.days) {
      for (const e of day.entries) {
        if (e.activity && !slugs.has(e.activity)) {
          throw new Error(`[${destination.slug}] itinerary day ${day.day} references unknown activity "${e.activity}"`);
        }
      }
    }
    for (const slug of destination.weDid) {
      if (!slugs.has(slug)) throw new Error(`[${destination.slug}] weDid references unknown activity "${slug}"`);
    }
    return { destination, itinerary, activities };
  });
  return cache;
}

/**
 * The places we actually went: the destination's cities that appear in the itinerary. Cities kept
 * only for "things to do" (e.g. Awaji) stay in the planner's filters but aren't listed as visited.
 */
export function tripCities(cities: string[], itinerary: Pick<Itinerary, "days">) {
  const visited = (c: string) => itinerary.days.some((d) => d.location.includes(c));
  return cities.filter((c) => c !== "Day trips" && visited(c));
}

/** "Nov 24 – Dec 7, 2026", or the trip's label (e.g. "Coming soon") when it has no dates yet. */
export function tripDateRange(trip: Destination["ourTrip"]) {
  if (!trip.start || !trip.end) return trip.label;
  return `${formatYmd(trip.start, { weekday: false })} – ${formatYmd(trip.end, { weekday: false, year: true })}`;
}

/** Trips with their own pages, planner and reminders. Coming-soon trips are left out. */
export function getLiveDestinations(): DestinationBundle[] {
  return getAllDestinations().filter((b) => b.destination.status === "live");
}

/** Trips announced but not published yet: shown as cards on /trips only. */
export function getComingSoonTrips(): DestinationBundle[] {
  return getAllDestinations().filter((b) => b.destination.status === "coming-soon");
}

/** The live trip with the most recent start date, featured as "Latest trip". */
export function getLatestTrip(): DestinationBundle | undefined {
  return getLiveDestinations().sort((a, b) => (b.destination.ourTrip.start ?? "").localeCompare(a.destination.ourTrip.start ?? ""))[0];
}

/** Any trip by slug, coming-soon included: for the trip page itself, which has a coming-soon version. */
export function getTrip(slug: string): DestinationBundle | undefined {
  return getAllDestinations().find((d) => d.destination.slug === slug);
}

/** A live trip by slug. Coming-soon trips return undefined, so their URLs 404. */
export function getDestination(slug: string): DestinationBundle | undefined {
  return getLiveDestinations().find((d) => d.destination.slug === slug);
}

export function getActivity(destinationSlug: string, activitySlug: string) {
  const bundle = getDestination(destinationSlug);
  const activity = bundle?.activities.find((a) => a.slug === activitySlug);
  return bundle && activity ? { ...bundle, activity } : undefined;
}
