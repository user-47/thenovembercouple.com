import Link from "next/link";
import { Frame } from "@/components/brand/Frame";
import { ExploreGrid } from "@/components/site/ExploreGrid";
import { InstagramSection } from "@/components/site/InstagramSection";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { featureOrder, pillarsIn } from "@/content/pillars";
import { site } from "@/content/site";
import { getLatestTrip } from "@/lib/destinations";

/** Hero photo (landscape). Swap `src` for another shot in public/images/. */
const heroImage = {
  src: "/images/library/img-1472.jpg" as string | undefined,
  alt: "The three-storey pagoda at Kiyomizu-dera, Kyoto, under a blue autumn sky",
  caption: "Kiyomizu-dera, Kyoto",
  position: "50% 22%",
};

/** The polaroid stack beside the featured trip. */
const tripSnaps = [
  { src: "/images/library/img-0951.jpg", alt: "One of us inside a light installation at teamLab Planets, Tokyo", position: "50% 45%" },
  { src: "/images/library/img-0965.jpg", alt: "One of us inside a light installation at teamLab Planets, Tokyo", position: "50% 45%" },
  { src: "/images/library/img-1530.jpg", alt: "A strawberry and matcha sweet in Kyoto", position: "50% 50%" },
];

export default function Home() {
  const latest = getLatestTrip();

  return (
    <>
      {/* Hero — full-bleed landscape photo under the header, copy on an espresso fade */}
      <section className="relative isolate overflow-hidden rounded-b-[2rem] bg-espresso lg:rounded-b-[2.75rem]">
        <div className="absolute inset-0 -z-10">
          <Frame src={heroImage.src} alt={heroImage.alt} label="Hero — landscape" position={heroImage.position} priority sizes="100vw" seed={1} className="h-full w-full" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-espresso/90 via-espresso/40 to-espresso/10 lg:bg-gradient-to-r lg:from-espresso/80 lg:via-espresso/35 lg:via-38% lg:to-transparent lg:to-65%" />
          <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-espresso/45 to-transparent" />
        </div>
        <div className="mx-auto flex min-h-[min(88svh,760px)] max-w-7xl items-end px-5 pb-14 pt-36 sm:px-8 lg:items-center lg:pb-20 lg:pt-36">
          <div className="max-w-xl text-white">
            <h1 className="display-caps text-[clamp(3.1rem,7.2vw,6rem)]">
              <span className="block text-[0.62em]">The</span>
              November
              <br />
              Couple
            </h1>
            <p className="display mt-5 text-xl font-medium tracking-normal sm:text-2xl">{site.tagline}</p>
            <span className="accent-rule mt-5" />
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">
              A modern couple&rsquo;s journey through travel, good food, beautiful homes and everyday moments that matter.
            </p>
            <Link href="/journal" className="btn btn-gloss btn-lg mt-9">
              Let&rsquo;s Explore <Icon name="arrow" className="h-4 w-4" strokeWidth={1.8} />
            </Link>
          </div>
        </div>
        {heroImage.src && (
          <p className="glass-dark absolute bottom-5 right-5 rounded-full px-3 py-1 text-[0.68rem] tracking-wide text-white sm:right-8">{heroImage.caption}</p>
        )}
      </section>

      {/* Who we are */}
      <section className="mx-auto max-w-7xl px-5 py-20 text-center sm:px-8 md:py-24">
        <h2 className="display text-3xl md:text-[2.6rem]">Who We Are</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-ink/75">
          We&rsquo;re {site.couple} — partners in life and adventure, sharing our experiences, discoveries and a little bit of our world.
        </p>
        <span className="accent-rule mx-auto mt-6" />
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {pillarsIn(featureOrder).map((p) => (
            <li key={p.slug} className={p.slug === "lifestyle" ? "col-span-2 sm:col-span-1" : ""}>
              <Link href={`/${p.slug}`} className="group flex flex-col items-center text-center">
                <span className="tile grid h-[76px] w-[76px] place-items-center rounded-[1.4rem] text-ink transition-transform duration-500 group-hover:-translate-y-1">
                  <Icon name={p.icon} className="h-9 w-9" strokeWidth={1.25} />
                </span>
                <span className="display mt-5 text-lg">{p.featureTitle}</span>
                <span className="mt-1.5 max-w-[12rem] text-sm leading-snug text-ink/65">{p.featureTagline}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/about" className="text-link mt-12 inline-flex items-center gap-2 text-sm">
          More about us <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </section>

      {/* Featured trip — photo with a diagonal edge, story, polaroids */}
      {latest && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-paper via-linen to-taupe/70 shadow-soft ring-1 ring-white/80 lg:grid lg:min-h-[420px] lg:grid-cols-12">
            <div className="relative aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:[clip-path:polygon(0_0,100%_0,84%_100%,0_100%)]">
              <Frame
                src={latest.destination.coverImage}
                alt={latest.destination.coverImageAlt ?? `Our ${latest.destination.name} trip`}
                label={`${latest.destination.name} — featured story image`}
                position="50% 62%"
                seed={1}
                className="h-full w-full"
                sizes="(max-width: 1024px) 100vw, 42vw"
              />
            </div>
            <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-4 lg:py-14 lg:pl-4 lg:pr-6">
              <p className="eyebrow text-bronze">Travel Journal</p>
              <h2 className="display mt-3 text-3xl md:text-[2.3rem]">{latest.destination.name}: Our Latest Adventure</h2>
              <p className="mt-4 leading-relaxed text-ink/75">{latest.destination.intro}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link href={`/trips/${latest.destination.slug}`} className="btn btn-outline">
                  Read the Full Travel Story <Icon name="arrow" className="h-4 w-4" strokeWidth={1.6} />
                </Link>
                <Link href={`/trips/${latest.destination.slug}/planner`} className="text-link text-sm">
                  Plan your own trip
                </Link>
              </div>
            </div>
            <Reveal className="relative mx-auto h-72 w-full max-w-sm pb-10 lg:col-span-3 lg:mx-0 lg:h-auto lg:max-w-none lg:pb-0" delay={0.1}>
              <Polaroid snap={tripSnaps[0]} className="left-[8%] top-[6%] w-[46%] -rotate-[6deg] lg:left-[4%] lg:top-[9%]" />
              <Polaroid snap={tripSnaps[1]} className="right-[6%] top-[14%] w-[44%] rotate-[5deg] lg:right-[6%] lg:top-[20%]" />
              <Polaroid snap={tripSnaps[2]} className="bottom-[6%] left-[26%] w-[44%] -rotate-[2deg] lg:bottom-[16%] lg:left-[20%]" />
            </Reveal>
          </div>
        </section>
      )}

      {/* Explore our world */}
      <section id="explore" className="mx-auto max-w-7xl px-5 pt-20 text-center sm:px-8 md:pt-24">
        <h2 className="display text-3xl md:text-[2.6rem]">Explore Our World</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink/70">From travel tips to home inspiration, find content that fits your vibe.</p>
        <div className="mt-10 text-left">
          <ExploreGrid />
        </div>
      </section>

      {/* Instagram and YouTube — the newsletter and footer follow from the layout */}
      <div className="pt-20 md:pt-24">
        <InstagramSection />
      </div>
    </>
  );
}

function Polaroid({ snap, className }: { snap: (typeof tripSnaps)[number]; className: string }) {
  return (
    <div className={`absolute rounded-md bg-white p-2 pb-6 shadow-[0_22px_40px_-18px_rgba(33,26,22,0.45)] ${className}`}>
      <Frame src={snap.src} alt={snap.alt} position={snap.position} quiet className="aspect-square rounded-[3px]" sizes="200px" />
    </div>
  );
}
