"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Emblem } from "@/components/brand/Emblem";
import { Icon } from "@/components/ui/Icon";
import { pillars } from "@/content/pillars";
import { site } from "@/content/site";

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/**
 * Fixed header. On the homepage it sits transparently over the hero photo; everywhere else,
 * and once you scroll, it becomes a floating frosted-glass bar.
 */
export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  // Pages that open with a full-bleed photo hero: the header floats transparently over it.
  const onHero = pathname === "/" || pathname === "/travel";
  const overlay = onHero && !scrolled && !open;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {open && <div aria-hidden className="page-backdrop fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)} />}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-6 rounded-card px-4 transition-all duration-500 sm:px-6 ${
            overlay ? "h-20 border border-transparent text-white lg:h-24" : "glass h-16 text-ink"
          }`}
        >
          <Link href="/" aria-label={`${site.name}, home`} className="shrink-0">
            {overlay ? <Emblem size={76} tone="light" priority className="h-16 w-16 lg:h-[76px] lg:w-[76px]" /> : <Emblem size={42} variant="compact" priority />}
          </Link>

          <nav className="hidden items-center gap-9 lg:flex" aria-label="Primary">
            {site.nav.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative py-2 text-[0.92rem] font-medium ${overlay ? "on-photo" : ""}`}
                >
                  {n.label}
                  <span
                    className={`absolute inset-x-0 -bottom-1 h-[3px] rounded-full bg-gradient-to-r from-champagne to-antique transition-transform duration-300 ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center lg:flex">
            <FollowUs onDark={overlay} />
          </div>

          <button
            type="button"
            className={`-mr-1 grid h-11 w-11 place-items-center rounded-full lg:hidden ${overlay ? "glass-dark" : ""}`}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "close" : "menu"} className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>

        {open && (
          <nav id="mobile-nav" className="glass-sheet mx-auto mt-2 max-w-7xl rounded-card px-6 pb-7 pt-5 lg:hidden" aria-label="Mobile">
            <ul className="space-y-1">
              {[...site.nav, ...pillars.filter((p) => !site.nav.some((n) => n.href === `/${p.slug}`)).map((p) => ({ href: `/${p.slug}`, label: p.title })), { href: "/work-with-us", label: "Work with us" }].map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={isActive(pathname, n.href) ? "page" : undefined} className="display block py-1.5 text-2xl">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <FollowUs />
            </div>
          </nav>
        )}
      </header>
      {/* Pages other than the homepage start below the bar */}
      {!onHero && <div aria-hidden className="h-[5.5rem]" />}
    </>
  );
}

function FollowUs({ onDark = false }: { onDark?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-5 pr-2 text-[0.85rem] font-medium ${
        onDark ? "glass-dark text-white" : "border border-ink/70 bg-white/50"
      }`}
    >
      <span className="mr-1">Follow Us</span>
      {site.socials.map((s) => (
        <a
          key={s.href}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${s.label} (opens in a new tab)`}
          className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${onDark ? "hover:bg-white/20" : "hover:bg-ink hover:text-linen"}`}
        >
          <Icon name={s.icon} className="h-[17px] w-[17px]" strokeWidth={1.5} />
        </a>
      ))}
    </div>
  );
}
