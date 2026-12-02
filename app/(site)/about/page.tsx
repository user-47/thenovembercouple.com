import type { Metadata } from "next";
import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { Frame } from "@/components/brand/Frame";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description: "Meet Olumide and Tosin, the couple behind The November Couple: travel, food, homes and family life, from Calgary, Canada.",
};

const facts = [
  ["Who", site.couple],
  ["Home base", `${site.homeBase}, Canada`],
  ["Family", "Two little ones"],
  ["Birthday", "November 30, both of us"],
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-24">
      <div className="grid gap-14 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <Frame
            src="/images/library/img-0593.jpg"
            alt="The two of us at Tokyo Disneyland"
            label="The two of us"
            position="50% 55%"
            seed={3}
            className="aspect-[4/5] rounded-sheet"
            sizes="(max-width: 1024px) 100vw, 40vw"
            priority
          />
        </Reveal>
        <div className="lg:col-span-6 lg:col-start-7 lg:pt-10">
          <p className="eyebrow text-bronze">About us</p>
          <h1 className="display mt-6 text-5xl sm:text-6xl">
            Hey, we&rsquo;re <em className="bronze-text">{site.couple}</em>!
          </h1>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-espresso/90">
            <p>
              We&rsquo;re a couple based in {site.homeBase}, Canada, with two little ones and a love for travel, good food and beautiful spaces.
              The November Couple is where we share a bit of our life: trips we&rsquo;ve planned, places we&rsquo;ve found and the things we enjoy
              closer to home.
            </p>
            <p>If you&rsquo;re looking for ideas for your next trip, a new restaurant to try or a bit of home inspiration, you&rsquo;re in the right place.</p>
          </div>

          <div className="mt-10 rounded-card bg-paper p-7 shadow-card ring-1 ring-white">
            <h2 className="display text-2xl">Why November?</h2>
            <p className="mt-3 leading-relaxed text-espresso/90">
              We share a birthday: November 30, the very last day of November. Same day, same month, which makes November ours. That&rsquo;s
              where the name comes from. In 2026 we spent our birthday in Japan.
            </p>
          </div>

          <dl className="mt-10 divide-y divide-rule border-y border-rule">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3 text-sm">
                <dt className="eyebrow pt-0.5 text-[0.6rem] text-stone">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/journal" className="btn btn-primary btn-lg">
              Read our stories
            </Link>
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="text-link px-2 py-3 text-sm">
              Say hi on Instagram ↗
            </a>
          </div>
        </div>
      </div>
      <div className="mt-28 flex justify-center">
        <Emblem size={140} />
      </div>
    </div>
  );
}
