import Link from "next/link";
import { Frame } from "@/components/brand/Frame";
import { Icon } from "@/components/ui/Icon";
import { exploreOrder, pillarsIn } from "@/content/pillars";

/** "Explore our world": one glossy photo card per pillar. */
export function ExploreGrid() {
  return (
    <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
      {pillarsIn(exploreOrder).map((p, i) => (
        <li key={p.slug} className="w-[72%] shrink-0 snap-start sm:w-auto">
          <Link
            href={`/${p.slug}`}
            className="sheen group relative block overflow-hidden rounded-[1.25rem] shadow-soft transition-transform duration-500 hover:-translate-y-1"
          >
            <Frame
              src={p.image}
              alt={p.imageAlt ?? p.cardTitle}
              position={p.imagePosition}
              seed={i}
              bare
              className="aspect-[4/3] transition-transform duration-700 group-hover:scale-[1.04] lg:aspect-[5/4]"
              sizes="(max-width: 640px) 72vw, 20vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-espresso/25 to-espresso/5" />
            {!p.image && (
              <span className="absolute left-3 top-3 rounded-full bg-white/70 px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-ink/70">
                Photo placeholder
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2.5 px-4 pb-5 text-center text-white">
              <span className="glass-dark grid h-11 w-11 place-items-center rounded-full">
                <Icon name={p.icon} className="h-[22px] w-[22px]" strokeWidth={1.4} />
              </span>
              <span className="display text-lg leading-tight drop-shadow-sm">{p.cardTitle}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
