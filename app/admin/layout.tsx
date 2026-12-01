import type { Metadata } from "next";

/** Private studio: never indexed, never cached, no analytics (the public site layout isn't used here). */
export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · TNC Studio" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-studio">{children}</div>;
}
