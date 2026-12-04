import Link from "next/link";
import { Frame } from "@/components/brand/Frame";
import { NewsletterForm } from "./NewsletterForm";

/** Real photo for the newsletter band, e.g. "/images/home/coffee.jpg" (a cosy still life works best). */
const image: string | undefined = "/images/library/img-1413.jpg";

export function NewsletterSection() {
  return (
    <section className="mx-auto mt-24 max-w-7xl px-5 sm:px-8 md:mt-28">
      <div className="relative isolate overflow-hidden rounded-panel bg-espresso shadow-soft">
        <div className="absolute inset-0 -z-10">
          <Frame src={image} position="50% 55%" alt="A matcha dessert at a café in Kyoto" seed={2} bare className="h-full w-full" sizes="(max-width: 768px) 100vw, 60vw" />
        </div>
        <div className="absolute inset-0 -z-10 scrim-wash md:scrim-panel" />
        {!image && (
          <span className="absolute left-4 top-4 rounded-full bg-white/70 px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-ink/70">
            Photo placeholder · Coffee at home
          </span>
        )}
        <div className="grid px-6 pb-10 pt-40 sm:px-10 md:min-h-[320px] md:grid-cols-12 md:items-center md:py-14">
          <div className="text-white md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-7">
            <h2 className="display text-3xl md:text-[2.6rem]">A little more from us</h2>
            <p className="mt-3 text-white/80">Travel ideas, good finds and the occasional update, straight to your inbox.</p>
            <NewsletterForm tone="onDark" />
            <p className="mt-4 text-xs text-white/75">
              Occasional emails from The November Couple. Unsubscribe any time in one click. Read our{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
                privacy policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
