import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Destination } from "@/lib/schema";

/**
 * Trip FAQ: native <details> accordions (keyboard and screen-reader friendly, no JS),
 * plus FAQPage structured data so search engines can show the answers.
 */
export function TripFaq({ d, intro }: { d: Destination; intro?: string }) {
  if (d.faqs.length === 0) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: d.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 pt-28 sm:px-8">
      <SectionHeading
        align="center"
        eyebrow="Good to know"
        title={`${d.name} with kids: your questions`}
        intro={intro ?? "The things families usually want to know before they book."}
      />
      <div className="mt-14 space-y-3">
        {d.faqs.map((f) => (
          <details key={f.q} className="group rounded-card border border-rule bg-paper open:shadow-[0_18px_40px_-28px_rgb(var(--espresso-rgb)/0.45)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 [&::-webkit-details-marker]:hidden">
              <span className="display text-lg leading-snug sm:text-xl">{f.q}</span>
              <span aria-hidden className="relative h-4 w-4 shrink-0 text-bronze">
                <span className="absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 bg-current" />
                <span className="absolute left-1/2 top-0 h-4 w-px -translate-x-1/2 bg-current transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" />
              </span>
            </summary>
            <div className="px-6 pb-6">
              <p className="max-w-2xl leading-relaxed text-espresso/85">{f.a}</p>
              {f.links.length > 0 && (
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {f.links.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="text-link">
                      {l.label} ↗
                    </a>
                  ))}
                </p>
              )}
            </div>
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </section>
  );
}
