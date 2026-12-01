import { Frame } from "@/components/brand/Frame";
import { NewsletterForm } from "./NewsletterForm";

/** Real photo for the newsletter band, e.g. "/images/home/coffee.jpg" (a cosy still life works best). */
const image: string | undefined = "/images/library/img-1413.jpg";

export function NewsletterSection() {
  return (
    <section className="mx-auto mt-24 max-w-7xl px-5 sm:px-8 md:mt-28">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-espresso shadow-soft">
        <div className="absolute inset-0 -z-10">
          <Frame src={image} position="50% 55%" alt="A matcha dessert at a café in Kyoto" seed={2} bare className="h-full w-full" sizes="(max-width: 768px) 100vw, 60vw" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-espresso via-espresso/85 to-espresso/30 md:bg-gradient-to-r md:from-transparent md:from-15% md:via-espresso/80 md:via-50% md:to-espresso md:to-75%" />
        {!image && (
          <span className="absolute left-4 top-4 rounded-full bg-white/70 px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-ink/70">
            Photo placeholder · Coffee at home
          </span>
        )}
        <div className="grid px-6 pb-10 pt-40 sm:px-10 md:min-h-[320px] md:grid-cols-12 md:items-center md:py-14">
          <div className="text-white md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-7">
            <h2 className="display text-3xl md:text-[2.6rem]">Stay in the Loop</h2>
            <p className="mt-3 text-white/80">Get travel tips, lifestyle ideas and more — straight to your inbox.</p>
            <NewsletterForm tone="onDark" />
          </div>
        </div>
      </div>
    </section>
  );
}
