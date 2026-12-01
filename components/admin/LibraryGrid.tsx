"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { library } from "@/lib/studio/library";

export function LibraryGrid() {
  const [shape, setShape] = useState<"all" | "landscape" | "portrait">("all");
  const [copied, setCopied] = useState("");
  const photos = library.filter((p) => shape === "all" || (shape === "landscape" ? p.width > p.height : p.height >= p.width));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl md:text-4xl">Photo library</h1>
          <p className="mt-2 max-w-xl text-[0.92rem] text-ink/70">
            {library.length} photos, resized and stripped of location data. Use one in a template, or copy its path for the website.
          </p>
        </div>
        <div className="flex gap-1 rounded-full bg-white/70 p-1 ring-1 ring-white">
          {(["all", "landscape", "portrait"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setShape(s)} className={`rounded-full px-4 py-1.5 text-[0.8rem] font-medium capitalize ${shape === s ? "bg-ink text-linen" : "text-ink/70 hover:text-ink"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {photos.map((p) => (
          <li key={p.id} className="group overflow-hidden rounded-[1.25rem] bg-white/70 shadow-[0_14px_30px_-24px_rgba(33,26,22,0.6)] ring-1 ring-white">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Image src={p.src} alt={p.alt || p.id} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
            </div>
            <div className="space-y-2 p-3">
              <p className="flex justify-between text-[0.72rem] text-stone">
                <span>{p.id}</span>
                <span>
                  {p.width}×{p.height}
                  {p.takenAt ? ` · ${p.takenAt.slice(5)}` : ""}
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5 text-[0.75rem] font-medium">
                <Link href={`/admin/thumbnails?photo=${encodeURIComponent(p.src)}`} className="rounded-full bg-ink px-3 py-1 text-linen hover:bg-espresso">
                  Thumbnail
                </Link>
                <Link href={`/admin/questions?photo=${encodeURIComponent(p.src)}`} className="rounded-full px-3 py-1 ring-1 ring-ink/30 hover:bg-white">
                  Card
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(p.src).catch(() => {});
                    setCopied(p.id);
                  }}
                  className="rounded-full px-3 py-1 ring-1 ring-ink/30 hover:bg-white"
                >
                  {copied === p.id ? "Copied" : "Copy path"}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
