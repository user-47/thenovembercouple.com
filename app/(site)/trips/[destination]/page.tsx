import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arc, Ring } from "@/components/brand/Arc";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { describeRule } from "@/lib/booking-rules";
import { formatYmd } from "@/lib/dates";
import { TripFaq } from "@/components/site/TripFaq";
import { getAllDestinations, getTrip, tripCities, tripDateRange, type DestinationBundle } from "@/lib/destinations";

// Live trips get the full page; coming-soon trips get a short page with their FAQ.
export function generateStaticParams() {
  return getAllDestinations().map((d) => ({ destination: d.destination.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ destination: string }> }): Promise<Metadata> {
  const b = getTrip((await params).destination);
  if (!b) return {};
  if (b.destination.status !== "live")
    return {
      title: `${b.destination.name} with kids: what to know before you go`,
      description: `Our ${b.destination.name} trip is coming soon. Until then, answers to the questions families ask most.`,
    };
  return {
    title: `${b.destination.name} with kids: our itinerary and trip planner`,
    description: `${b.destination.tagline} ${b.itinerary.days.length} days, every booking date, and a planner to make it yours.`,
  };
}

const statusLabel = { booked: "Booked", reserved: "Reserved", "to-book": "To book" } as const;

export default async function DestinationPage({ params }: { params: Promise<{ destination: string }> }) {
  const b = getTrip((await params).destination);
  if (!b) notFound();
  if (b.destination.status !== "live") return <ComingSoonTripPage trip={b} />;
  const { destination: d, itinerary, activities } = b;
  const bySlug = new Map(activities.map((a) => [a.slug, a]));
  const mustBook = activities.filter((a) => a.booking.sellOutRisk === "extreme" || a.booking.sellOutRisk === "high");
  const preBook = activities.filter((a) => a.booking.level === "essential").length;
  // Everything we didn't do on this trip, grouped by city in the trip's own city order.
  const more = activities
    .filter((a) => !a.tncDays?.length)
    .sort((a, b) => d.cities.indexOf(a.city) - d.cities.indexOf(b.city));
  const glance: [string, string][] = [
    ["When", tripDateRange(d.ourTrip)],
    ["Length", `${itinerary.days.length} days`],
    ["Where", tripCities(d.cities).join(", ")],
    ["Travelling with", site.kidsAges],
    ["Experiences", `${activities.length}, all with booking notes`],
    ["Must pre-book", `${preBook} (dates in the planner)`],
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-10 text-center sm:px-8 sm:pt-16">
          <div className="relative mx-auto w-fit px-12 py-12 sm:px-20 sm:py-14">
            <Ring oval className="pointer-events-none absolute inset-0 h-full w-full opacity-50" />
            <p className="eyebrow relative text-stone">
              {d.ourTrip.label} · {itinerary.days.length} days
            </p>
            <h1 className="display relative mt-6 text-7xl sm:text-8xl md:text-9xl">{d.name}</h1>
          </div>
          <p className="relative mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-espresso/85">{d.intro}</p>
          <div className="relative mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
            <Link href={`/trips/${d.slug}/planner`} className="btn btn-primary btn-lg">
              Open the trip planner
            </Link>
            <a href="#itinerary" className="text-link px-2 py-3 text-sm">
              See what we did ↓
            </a>
            {more.length > 0 && (
              <a href="#more-to-do" className="text-link px-2 py-3 text-sm">
                {more.length} more things to do ↓
              </a>
            )}
          </div>
        </div>
      </section>

      {/* At a glance */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <dl className="grid grid-cols-2 border-l border-t border-rule bg-paper md:grid-cols-3 lg:grid-cols-6">
          {glance.map(([k, v]) => (
            <div key={k} className="border-b border-r border-rule p-5 sm:p-6">
              <dt className="eyebrow text-[0.6rem] text-stone">{k}</dt>
              <dd className="figure mt-2 text-sm leading-snug text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-center text-xs text-stone">{itinerary.summary}</p>
      </section>

      {/* Book early */}
      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="eyebrow text-bronze-light">The golden rule</p>
              <h2 className="display mt-4 text-5xl">In {d.name}, the best things sell out in minutes.</h2>
              <p className="mt-6 leading-relaxed text-paper/75">
                Many tickets are released on a fixed day at a fixed time ({d.timezoneLabel}). Add them to your plan and we&rsquo;ll tell you the
                exact moment, in your own time zone, and remind you.
              </p>
            </div>
            <ul className="divide-y divide-paper/15 border-y border-paper/15 md:col-span-8">
              {mustBook.map((a) => (
                <li key={a.slug}>
                  <Link href={`/trips/${d.slug}/${a.slug}`} className="group flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between">
                    <span className="display text-2xl group-hover:text-bronze-light">{a.name}</span>
                    <span className="text-sm text-paper/70">{describeRule(a.booking.rule, d.timezoneLabel)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Itinerary */}
      <section id="itinerary" className="mx-auto max-w-5xl scroll-mt-24 px-5 pt-24 sm:px-8">
        <SectionHeading
          align="center"
          eyebrow="What we did"
          title={`Our ${itinerary.days.length} days`}
          intro="Exactly what we planned, paced for a three- and five-year-old. Copy it into the planner and it maps onto your own dates."
        />

        <ol className="mt-20 space-y-20">
          {itinerary.days.map((day) => (
            <li key={day.day}>
              <Reveal>
                {day.transfer && (
                  <p className="mb-10 border-y border-bronze/40 py-4 text-center text-sm italic text-espresso">{day.transfer}</p>
                )}
                <div className="grid gap-6 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <p className="eyebrow text-bronze">Day {day.day}</p>
                    <p className="display mt-2 text-4xl">{formatYmd(day.date)}</p>
                    <p className="eyebrow mt-3 text-stone">{day.location}</p>
                  </div>
                  <div className="md:col-span-8">
                    <h3 className="display text-3xl italic">{day.title}</h3>
                    <ul className="mt-6 divide-y divide-rule border-t border-rule">
                      {day.entries.map((e, i) => {
                        const a = e.activity ? bySlug.get(e.activity) : undefined;
                        return (
                          <li key={i} className="grid grid-cols-[5.5rem_1fr] gap-4 py-4 text-[0.95rem]">
                            <span className="text-sm font-medium text-espresso">{e.time}</span>
                            <span className="leading-relaxed">
                              {a ? (
                                <Link href={`/trips/${d.slug}/${a.slug}`} className="link-underline">
                                  {e.title}
                                </Link>
                              ) : (
                                e.title
                              )}
                              {e.status && (
                                <span className={`eyebrow ml-3 inline-block px-2 py-0.5 text-[0.55rem] ${e.status === "to-book" ? "border border-alert text-alert" : "bg-ok text-paper"}`}>
                                  {statusLabel[e.status]}
                                </span>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>

      </section>

      {/* Everything else */}
      {more.length > 0 && (
        <section id="more-to-do" className="mx-auto max-w-5xl scroll-mt-24 px-5 pt-28 sm:px-8">
          <SectionHeading
            align="center"
            eyebrow="Everything else"
            title={`More to do in ${d.name}`}
            intro={`${more.length} things that weren't on our trip this time, with the same booking notes. Add any of them to your plan in the planner.`}
          />
          <ul className="mt-14 grid border-t border-rule md:grid-cols-2 md:gap-x-10">
            {more.map((a) => (
              <li key={a.slug} className="border-b border-rule">
                <Link href={`/trips/${d.slug}/${a.slug}`} className="group block py-6">
                  <p className="eyebrow text-[0.6rem] text-stone">{a.city}</p>
                  <p className="display mt-2 text-2xl leading-tight group-hover:text-bronze">{a.name}</p>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-espresso/80">{a.summary}</p>
                  {a.booking.level !== "none" && <p className="mt-3 text-xs font-medium text-ink">{describeRule(a.booking.rule, d.timezoneLabel)}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <TripFaq d={d} intro={`The questions families ask most about ${d.name} with little ones, answered.`} />

      <section className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="mt-24 text-center">
          <Arc className="mx-auto" width={180} />
          <p className="display mt-8 text-4xl">Make it yours.</p>
          <p className="mx-auto mt-4 max-w-md text-espresso/80">
            Copy our whole trip in one tap, swap things out, and get a calendar of every ticket release.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={`/trips/${d.slug}/planner`} className="btn btn-primary">
              Plan your {d.name} trip
            </Link>
            {d.essentials.length > 0 && (
              <Link href={`/trips/${d.slug}/essentials`} className="btn btn-ghost">
                Travel essentials
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/** A trip we've announced but not published: the name, a promise, and the FAQ in the meantime. */
function ComingSoonTripPage({ trip: { destination: d } }: { trip: DestinationBundle }) {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-16">
        <div className="relative overflow-hidden rounded-panel bg-espresso px-8 py-20 text-center sm:px-16 sm:py-28">
          <span aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-champagne/40" />
          <span aria-hidden className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-champagne/25" />
          <span aria-hidden className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-champagne/20" />
          <div className="relative on-photo">
            <span className="glass-dark inline-block rounded-full px-4 py-1.5 text-xs font-medium tracking-wide text-white">{d.ourTrip.label}</span>
            <h1 className="display mt-8 text-7xl sm:text-8xl md:text-9xl">{d.name}</h1>
            <span className="accent-rule mx-auto mt-8" />
            <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-white/85">{d.intro}</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a href="#faq" className="btn btn-gloss btn-lg">
                Read the FAQ
              </a>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-glass btn-lg">
                Follow along on Instagram
              </a>
            </div>
          </div>
        </div>
      </section>
      <TripFaq d={d} intro={`Our ${d.name} plan and planner are on the way. In the meantime, here's what families usually want to know.`} />
      <div className="pb-8" />
    </>
  );
}
