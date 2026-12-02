"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export interface HeroSlide {
  src: string;
  alt: string;
  /** Place name shown in the corner chip. */
  caption: string;
  /** CSS object-position for the crop. */
  position?: string;
}

/**
 * Full-bleed hero with timed photos. The text (children) stays put while the photos crossfade.
 * Pauses on hover, keyboard focus and when the tab is hidden; starts paused for people who prefer
 * reduced motion; previous/next, dots, pause/play and swipe are all available.
 */
export function HeroSlides({ slides, interval = 7000, label, children }: { slides: HeroSlide[]; interval?: number; label: string; children: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  // Each reason to pause is tracked on its own, so one ending doesn't cancel another.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false); // keyboard focus only; mouse clicks don't freeze it
  const [hidden, setHidden] = useState(false);
  // The first photo renders zoomed-in, then eases out once mounted, like every photo after it.
  const [mounted, setMounted] = useState(false);
  const hold = hovered || focused || hidden;
  const touch = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    requestAnimationFrame(() => setMounted(true));
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!playing || hold || count < 2) return;
    const t = setTimeout(() => go(index + 1), interval);
    return () => clearTimeout(t);
  }, [index, playing, hold, count, interval, go]);

  const current = slides[index];

  return (
    <section
      className="relative isolate overflow-hidden rounded-b-panel bg-espresso lg:rounded-b-hero"
      aria-roledescription={count > 1 ? "carousel" : undefined}
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocused(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      {/* Photos */}
      <div className="absolute inset-0 -z-10">
        {slides.map((s, i) => (
          <div
            key={s.src}
            role={count > 1 ? "group" : undefined}
            aria-roledescription={count > 1 ? "slide" : undefined}
            aria-label={count > 1 ? `${i + 1} of ${count}: ${s.caption}` : undefined}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${i === index ? "opacity-100" : "opacity-0"}`}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              sizes="100vw"
              className={`object-cover transition-transform ease-out motion-reduce:transition-none ${i === index && mounted ? "scale-100 duration-[8000ms]" : "scale-[1.06] delay-[1300ms] duration-0"}`}
              style={{ objectPosition: s.position }}
            />
          </div>
        ))}
        <div aria-hidden className="absolute inset-0 scrim-bottom lg:scrim-left" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-40 scrim-top" />
      </div>

      {children}

      {/* Caption and controls */}
      {count > 0 && (
        <div className="absolute inset-x-0 bottom-5 z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 sm:bottom-6 sm:px-8">
          <p data-caption className="glass-dark shrink-0 rounded-full px-3 py-1 text-[0.7rem] tracking-wide text-white" aria-live={playing && !hold ? "off" : "polite"}>
            {current.caption}
          </p>
          {count > 1 && (
            <div className="glass-dark ml-auto flex shrink-0 items-center gap-1 rounded-full p-1 text-white">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15">
                <Icon name="arrow" className="h-4 w-4 rotate-180" strokeWidth={1.8} />
              </button>
              <ul className="flex items-center gap-1 px-1">
                {slides.map((s, i) => (
                  <li key={s.src}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Show photo ${i + 1}: ${s.caption}`}
                      aria-current={i === index ? "true" : undefined}
                      className="grid h-8 w-5 place-items-center"
                    >
                      <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-champagne" : "w-1.5 bg-white/70"}`} />
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15">
                <Icon name="arrow" className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15"
              >
                {playing ? (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
