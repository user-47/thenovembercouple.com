import Image from "next/image";
import Link from "next/link";
import { library } from "@/lib/studio/library";

export const metadata = { title: "Overview" };

const TOOLS = [
  {
    href: "/admin/carousel",
    title: "Carousels",
    body: "A whole Instagram carousel: cover, tips, Q&A, giveaway and end slide, numbered and downloaded in one go.",
    image: "/images/library/img-1421.jpg",
  },
  {
    href: "/admin/thumbnails",
    title: "Thumbnails",
    body: "Photo + title + emblem, exported for YouTube, Instagram, Stories and Pinterest from one design.",
    image: "/images/library/img-1472.jpg",
  },
  {
    href: "/admin/giveaway",
    title: "Giveaway cards",
    body: "Prize, entry steps, end date and the fine print Instagram and Canadian contest rules expect.",
    image: "/images/library/img-1163.jpg",
  },
  {
    href: "/admin/questions",
    title: "Question cards",
    body: "Ask us anything, this or that, polls, and answer slides for a Q&A carousel.",
    image: "/images/library/img-1293.jpg",
  },
];

export default function Overview() {
  return (
    <div className="max-w-6xl">
      <h1 className="display text-3xl md:text-4xl">Welcome back</h1>
      <p className="mt-2 max-w-xl text-ink/70">Make on-brand graphics in minutes. Everything exports at the exact size each platform wants: a PNG, or an MP4 when a design has a video in it.</p>

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {TOOLS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="sheen group relative block overflow-hidden rounded-sheet bg-espresso text-white shadow-soft">
              <div className="relative aspect-[4/3] xl:aspect-[4/5]">
                <Image src={t.image} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 scrim-bottom" />
              </div>
              <div className="on-photo absolute inset-x-0 bottom-0 p-6">
                <p className="display text-2xl">{t.title}</p>
                <p className="mt-2 text-[0.85rem] leading-relaxed text-white/80">{t.body}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Link href="/admin/outreach" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-sheet bg-white/60 p-6 ring-1 ring-white transition-colors hover:bg-white md:px-8">
        <div>
          <h2 className="display text-xl">Brand outreach</h2>
          <p className="mt-1 text-sm text-ink/70">Find brands that fit, review a personal intro and send it with the media kit attached. Follow-ups stop when they reply.</p>
        </div>
        <span className="text-link text-sm">Open →</span>
      </Link>

      <section className="mt-12 rounded-sheet bg-white/60 p-6 ring-1 ring-white md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="display text-xl">Photo library</h2>
            <p className="mt-1 text-sm text-ink/70">{library.length} photos, cleaned of location data. Add more with <code className="rounded bg-taupe/50 px-1.5 py-0.5 text-[0.8rem]">npm run photos:import</code>.</p>
          </div>
          <Link href="/admin/library" className="text-link text-sm">
            Browse all →
          </Link>
        </div>
        <ul className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-10">
          {library.slice(-10).map((p) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl">
              <Image src={p.src} alt={p.alt || p.id} fill sizes="120px" className="object-cover" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
