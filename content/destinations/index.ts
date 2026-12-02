/**
 * Destination registry.
 * To add a trip: create content/destinations/<slug>/{destination,itinerary,activities}.json
 * and add one entry below. Everything else (pages, planner, reminders) is generated.
 *
 * A trip that's still "coming-soon" only needs destination.json (no dates, itinerary or
 * activities yet). It shows as a card on /trips and gets no pages until its status is "live".
 */
import japanDestination from "./japan/destination.json";
import japanItinerary from "./japan/itinerary.json";
import japanActivities from "./japan/activities.json";
import barcelonaDestination from "./barcelona/destination.json";

export const rawDestinations: { destination: unknown; itinerary?: unknown; activities?: unknown }[] = [
  { destination: japanDestination, itinerary: japanItinerary, activities: japanActivities },
  { destination: barcelonaDestination },
];
