import type { Metadata } from "next";

/** Private studio: never indexed, never cached, no analytics (the public site layout isn't used here). */
export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · TNC Studio" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[radial-gradient(120%_80%_at_100%_0%,#fbf8f3_0%,#f3ede3_45%,#ebe1d2_100%)]">{children}</div>;
}
