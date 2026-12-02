import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { Frame } from "@/components/brand/Frame";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { getComingSoonTrips, getLiveDestinations, tripDateRange, type DestinationBundle } from "@/lib/destinations";

export const metadata: Metadata = {
  title: "Our Trips",
  description: "Our family trips, each with a day-by-day plan and a planner that tells you exactly what to book and when.",
};

export default function TripsPage() {
  const live = getLiveDestinations();
  const soon = getComingSoonTrips();
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-24">
      <SectionHeading
        eyebrow="Our trips"
        title="Where we've been, and how to do it too"
        intro="Each trip has our day-by-day plan and a planner that shows when every ticket goes on sale, then reminds you."
      />
      <div className="mt-16 grid gap-10 md:grid-cols-2">
        {live.map((b, i) => (
          <Reveal key={b.destination.slug} delay={i * 0.1}>
            <LiveTrip trip={b} seed={i + 1} />
          </Reveal>
        ))}
        {soon.map((b, i) => (
          <Reveal key={b.destination.slug} delay={(live.length + i) * 0.1}>
            <ComingSoonTrip trip={b} />
          </Reveal>
        ))}
        <Reveal delay={(live.length + soon.length) * 0.1} className={(live.length + soon.length) % 2 === 0 ? "md:col-span-2" : ""}>
          <div className={`flex flex-col items-center justify-center rounded-card border border-dashed border-rule p-10 text-center ${(live.length + soon.length) % 2 === 0 ? "py-16" : "h-full aspect-[4/5] sm:aspect-[5/6]"}`}>
            <p className="eyebrow text-stone">Next trip</p>
            <p className="display mt-4 text-4xl">Where should we go next?</p>
            <p className="mt-4 max-w-xs text-sm text-espresso/80">
              Tell us on{" "}
              <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="underline decoration-bronze underline-offset-4">
                Instagram
              </a>
              . Your idea might be our next planner.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

function LiveTrip({ trip: { destination: d, itinerary, activities }, seed }: { trip: DestinationBundle; seed: number }) {
  return (
    <Link href={`/trips/${d.slug}`} className="group block">
      <Frame
        src={d.coverImage}
        alt={d.coverImageAlt ?? d.name}
        label={d.name}
        sublabel={d.ourTrip.label}
        seed={seed}
        position={d.coverPosition ?? "50% 50%"}
        className="aspect-[4/5] rounded-card sm:aspect-[5/6]"
        sizes="(max-width: 768px) 100vw, 50vw"
      />
      <div className="mt-6 flex items-start justify-between gap-6">
        <div>
          <p className="eyebrow text-stone">{tripDateRange(d.ourTrip)}</p>
          <h2 className="display mt-2 text-5xl">{d.name}</h2>
          <p className="mt-3 max-w-md text-espresso/85">{d.tagline}</p>
          <p className="mt-3 text-xs text-stone">
            {itinerary.days.length} days · {activities.length} experiences
          </p>
        </div>
        <span className="eyebrow link-underline mt-8 shrink-0">See the trip →</span>
      </div>
    </Link>
  );
}

/** Announced, not published: no dates yet. Links to its short page with the FAQ. */
function ComingSoonTrip({ trip: { destination: d } }: { trip: DestinationBundle }) {
  return (
    <Link href={`/trips/${d.slug}`} className="group block">
      <div className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-card bg-espresso p-8 sm:aspect-[5/6] sm:p-10">
        {d.coverImage && (
          <Frame src={d.coverImage} alt={d.coverImageAlt ?? d.name} className="absolute inset-0 opacity-60" sizes="(max-width: 768px) 100vw, 50vw" />
        )}
        <span aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-champagne/40" />
        <span aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full border border-champagne/25" />
        <span className="glass-dark relative self-start rounded-full px-3.5 py-1.5 text-[0.7rem] font-medium tracking-wide text-white">{d.ourTrip.label}</span>
        <div className="relative on-photo">
          <h2 className="display text-[clamp(3.25rem,8vw,5.5rem)] leading-none">{d.name}</h2>
          <span className="accent-rule mt-6" />
        </div>
      </div>
      <div className="mt-6 flex items-start justify-between gap-6">
        <p className="max-w-md text-espresso/85">{d.tagline}</p>
        <span className="eyebrow link-underline mt-1 shrink-0">Read the FAQ →</span>
      </div>
    </Link>
  );
}
