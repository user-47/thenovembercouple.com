import type { Metadata } from "next";
import { studioFontVars } from "./studio-fonts";

/** Private studio: never indexed, never cached, no analytics (the public site layout isn't used here). */
export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · TNC Studio" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <div data-studio-fonts className={`min-h-screen bg-studio ${studioFontVars}`}>
      {children}
    </div>
  );
}
