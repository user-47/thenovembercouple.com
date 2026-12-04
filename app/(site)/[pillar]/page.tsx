import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Frame } from "@/components/brand/Frame";
import { HeroSlides } from "@/components/site/HeroSlides";
import { StoryGrid } from "@/components/site/StoryCard";
import { Icon } from "@/components/ui/Icon";
import { getPillar, pillars } from "@/content/pillars";
import { site } from "@/content/site";
import { getComingSoonTrips, getLatestTrip, getLiveDestinations, tripCities, tripDateRange } from "@/lib/destinations";
import { getAllPosts } from "@/lib/journal";

export const dynamicParams = false;

export function generateStaticParams() {
  return pillars.map((p) => ({ pillar: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ pillar: string }> }): Promise<Metadata> {
  const p = getPillar((await params).pillar);
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/${p.slug}` }, openGraph: { title: `${p.title} · ${site.name}`, description: p.description } };
}

export default async function PillarPage({ params }: { params: Promise<{ pillar: string }> }) {
  const p = getPillar((await params).pillar);
  if (!p) notFound();
  const posts = getAllPosts(p.slug);
  const isTravel = p.slug === "travel";
  // Travel opens with the latest trip as its hero; the list below shows the others.
  const latest = isTravel ? getLatestTrip() : undefined;
  const trips = isTravel ? getLiveDestinations().filter((b) => b.destination.slug !== latest?.destination.slug) : [];
  const soon = isTravel ? getComingSoonTrips() : [];
  const empty = posts.length === 0 && trips.length === 0 && soon.length === 0 && !latest;

  return (
    <>
      {latest && <LatestTripHero trip={latest} />}

      <section className={`mx-auto grid max-w-7xl items-end gap-10 px-5 sm:px-8 md:grid-cols-12 ${latest ? "pt-20 md:pt-24" : "pt-12 md:pt-20"}`}>
        <div className="md:col-span-6">
          <p className="eyebrow inline-flex items-center gap-3 text-bronze">
            <Icon name={p.icon} className="h-5 w-5" /> Collection
          </p>
          <h1 className="display mt-5 text-5xl md:text-7xl">{p.title}</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/80">{p.description}</p>
        </div>
        {!latest && (
          <Frame src={p.image} alt={p.imageAlt ?? p.title} position={p.imagePosition} label={`${p.title}: collection cover`} seed={pillars.indexOf(p)} className="aspect-[16/10] rounded-card md:col-span-6" sizes="(max-width: 768px) 100vw, 50vw" priority />
        )}
      </section>

      {trips.length + soon.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-20 sm:px-8 md:pt-28">
          <p className="eyebrow text-bronze">{latest ? "More trips" : "Trips"}</p>
          <ul className="mt-8 divide-y divide-rule border-y border-rule">
            {trips.map(({ destination: d, itinerary }) => (
              <li key={d.slug}>
                <Link href={`/trips/${d.slug}`} className="group grid items-center gap-6 py-8 md:grid-cols-12">
                  <Frame src={d.coverImage} alt={d.coverImageAlt ?? d.name} position={d.coverPosition ?? "50% 50%"} label={`${d.name}: trip cover`} seed={1} className="aspect-[4/3] rounded-2xl md:col-span-4" sizes="(max-width: 768px) 100vw, 33vw" />
                  <div className="md:col-span-7 md:col-start-6">
                    <p className="eyebrow text-[0.62rem] text-stone">
                      {tripDateRange(d.ourTrip)} · {itinerary.days.length} days
                    </p>
                    <h2 className="display mt-3 text-4xl md:text-5xl">{d.name}</h2>
                    <p className="mt-3 text-ink/75">{tripCities(d.cities, itinerary).join(" · ")}</p>
                    <p className="mt-4 max-w-xl leading-relaxed text-ink/80">{d.tagline}</p>
                    <span className="text-link mt-5 inline-block text-sm">Read the story →</span>
                  </div>
                </Link>
              </li>
            ))}
            {soon.map(({ destination: d }) => (
              <li key={d.slug}>
                <Link href={`/trips/${d.slug}`} className="group grid items-center gap-6 py-8 md:grid-cols-12">
                  <div className="relative flex aspect-[4/3] items-end overflow-hidden rounded-2xl bg-espresso p-6 md:col-span-4">
                    <span aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full border border-champagne/40" />
                    <span className="glass-dark relative rounded-full px-3 py-1 text-[0.7rem] font-medium tracking-wide text-white">{d.ourTrip.label}</span>
                  </div>
                  <div className="md:col-span-7 md:col-start-6">
                    <h2 className="display text-4xl md:text-5xl">{d.name}</h2>
                    <p className="mt-4 max-w-xl leading-relaxed text-ink/80">{d.tagline}</p>
                    <span className="text-link mt-5 inline-block text-sm">Read the FAQ →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {posts.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-20 sm:px-8 md:pt-28">
          <p className="eyebrow text-bronze">Stories</p>
          <div className="mt-8">
            <StoryGrid posts={posts} />
          </div>
        </section>
      )}

      {empty && (
        <section className="mx-auto max-w-2xl px-5 pt-24 text-center sm:px-8">
          <p className="display text-3xl md:text-4xl">Nothing here yet, but it&rsquo;s coming.</p>
          <p className="mt-4 text-ink/75">Catch the everyday stuff on Instagram in the meantime.</p>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-8">
            <Icon name="instagram" className="h-4 w-4" strokeWidth={1.5} /> {site.instagramHandle}
          </a>
        </section>
      )}
    </>
  );
}

/** Full-bleed hero for the newest trip (Travel page). Switches automatically when a newer trip goes live. */
function LatestTripHero({ trip }: { trip: NonNullable<ReturnType<typeof getLatestTrip>> }) {
  const d = trip.destination;
  return (
    <HeroSlides
      label={`Our latest trip: ${d.name}`}
      slides={d.coverImage ? [{ src: d.coverImage, alt: d.coverImageAlt ?? `Our ${d.name} trip`, caption: d.coverCaption ?? d.name, position: d.coverPosition ?? "50% 50%" }] : []}
    >
      <div className="mx-auto flex min-h-[min(80svh,720px)] max-w-7xl items-end px-5 pb-24 pt-36 sm:px-8 lg:items-center lg:pb-20">
        <div className="max-w-xl on-photo">
          <p className="eyebrow">
            Latest trip · {d.ourTrip.label}
          </p>
          <h2 className="display mt-5 text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02]">{d.headline ?? d.name}</h2>
          <span className="accent-rule mt-6" />
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">{d.teaser ?? d.tagline}</p>
          <p className="mt-4 text-sm text-white/80">
            {tripDateRange(d.ourTrip)} · {trip.itinerary.days.length} days · {tripCities(d.cities, trip.itinerary).join(", ")}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href={`/trips/${d.slug}`} className="btn btn-gloss btn-lg">
              Read our {d.name} story <Icon name="arrow" className="h-4 w-4" strokeWidth={1.8} />
            </Link>
            <Link href={`/trips/${d.slug}/planner`} className="text-sm font-medium underline decoration-champagne underline-offset-[0.35em] hover:decoration-white">
              See the trip planner
            </Link>
          </div>
        </div>
      </div>
    </HeroSlides>
  );
}
