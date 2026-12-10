import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { Icon } from "@/components/ui/Icon";
import { ProtectedEmail } from "@/components/ui/ProtectedEmail";
import { site } from "@/content/site";
import { NewsletterSection } from "./NewsletterSection";

export function Footer() {
  return (
    <>
      <NewsletterSection />
      <footer className="mt-16 rounded-t-panel bg-espresso text-linen md:mt-20">
        <div className="border-b border-linen/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <p className="eyebrow text-[0.62rem] text-champagne">For brands and tourism boards</p>
              <p className="display mt-2 text-2xl leading-tight md:text-3xl">Let&rsquo;s create something together.</p>
            </div>
            <Link href="/work-with-us" className="btn btn-gloss btn-lg self-start sm:self-auto">
              Work with us <span aria-hidden>&rarr;</span>
            </Link>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:gap-10">
            <Link href="/" aria-label={`${site.name}, home`} className="shrink-0">
              <Emblem size={84} tone="light" />
            </Link>
            <span aria-hidden className="hidden h-14 w-px bg-linen/20 sm:block" />
            <nav aria-label="Footer">
              <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[0.9rem]">
                {site.footerNav.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="link-underline text-linen/80 hover:text-linen">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <ul className="flex gap-3">
              {site.socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} (opens in a new tab)`}
                    className="glass-dark grid h-11 w-11 place-items-center rounded-full text-linen transition-colors hover:text-champagne"
                  >
                    <Icon name={s.icon} className="h-5 w-5" strokeWidth={1.4} />
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-sm text-linen/75">{site.tagline}</p>
          </div>
        </div>

        <div className="border-t border-linen/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-linen/75 sm:flex-row sm:justify-between sm:px-8">
            <span>
              © {new Date().getFullYear()} The November Couple ·{" "}
              <ProtectedEmail className="hover:text-linen" placeholder="" />
            </span>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <span>Some links earn us a small commission at no cost to you.</span>
              <Link href="/disclosure" className="underline underline-offset-2 hover:text-linen">
                Disclosure
              </Link>
              <Link href="/privacy" className="underline underline-offset-2 hover:text-linen">
                Privacy
              </Link>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
