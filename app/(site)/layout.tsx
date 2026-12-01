import { Analytics } from "@vercel/analytics/next";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

/** Public site: header, footer and analytics. The /admin studio has its own layout. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <Analytics />
    </>
  );
}
