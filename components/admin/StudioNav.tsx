"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const STUDIO_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/carousel", label: "Carousels" },
  { href: "/admin/thumbnails", label: "Thumbnails" },
  { href: "/admin/giveaway", label: "Giveaway cards" },
  { href: "/admin/questions", label: "Question cards" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/library", label: "Photo library" },
];

export function StudioNav({ vertical = false }: { vertical?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Studio">
      <ul className={vertical ? "space-y-1" : "no-scrollbar flex gap-1 overflow-x-auto"}>
        {STUDIO_NAV.map((n) => {
          const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
          return (
            <li key={n.href} className="shrink-0">
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-xl px-4 py-2.5 text-[0.88rem] font-medium transition-colors ${
                  active ? "bg-white/15 text-white ring-1 ring-white/15" : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
