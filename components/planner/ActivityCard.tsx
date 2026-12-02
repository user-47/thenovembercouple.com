import Link from "next/link";
import { Frame } from "@/components/brand/Frame";
import type { Activity, Destination } from "@/lib/schema";
import { describeRule } from "@/lib/booking-rules";
import { durationLabel, price } from "@/lib/format";
import { AddToTrip } from "./AddToTrip";
import { LevelBadge } from "./shared";

export function ActivityCard({
  a,
  d,
  index,
  wide = false,
  showDays = true,
  sizes,
}: {
  a: Activity;
  d: Destination;
  index: number;
  /** Landscape photo, for the trip page's two- and three-up grids. */
  wide?: boolean;
  /** The "On our trip · Day N" tag. Off on the trip page, which picks what we did by hand. */
  showDays?: boolean;
  sizes?: string;
}) {
  const href = `/trips/${d.slug}/${a.slug}`;
  const meta = [a.city, durationLabel(a.durationHrs)].filter(Boolean);
  const cost = price(a.priceFrom, d.currencySymbol);
  return (
    <article className="group flex flex-col bg-paper">
      <Link href={href} className="block" tabIndex={-1} aria-hidden>
        <Frame
          src={a.image}
          alt={a.imageAlt ?? a.name}
          label={a.name}
          sublabel={a.city}
          seed={index}
          credit={a.imageCredit}
          sizes={sizes}
          className={`${wide ? "aspect-[3/2]" : "aspect-[4/5]"} transition-transform duration-700 group-hover:scale-[1.01]`}
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={a.booking.level} />
          {showDays && a.tncDays?.length ? (
            <span className="eyebrow text-[0.6rem] text-bronze">On our trip · Day {a.tncDays.join(" & ")}</span>
          ) : null}
        </div>
        <h3 className="display mt-3 text-2xl leading-tight">
          <Link href={href} className="link-underline">
            {a.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-espresso/85">{a.summary}</p>
        {a.booking.level !== "none" && <p className="mt-4 text-sm font-medium text-ink">{describeRule(a.booking.rule, d.timezoneLabel)}</p>}
        <p className="mt-1 text-xs text-stone">
          {cost && <span className="figure text-ink">{cost}</span>}
          {cost && meta.length > 0 && " · "}
          {meta.join(" · ")}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <Link href={href} className="eyebrow link-underline text-[0.62rem]">
            Details
          </Link>
          <AddToTrip destination={d.slug} slug={a.slug} name={a.name} />
        </div>
      </div>
    </article>
  );
}
