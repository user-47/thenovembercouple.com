import type { Metadata, Viewport } from "next";
import { bodyFont, displayFont } from "@/app/fonts";
import { site } from "@/content/site";
import { tokensCss } from "@/lib/design/css";
import { palette } from "@/lib/design/tokens";
import "./globals.css";


export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: travel, food, homes and family life`, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: {
    siteName: site.name,
    type: "website",
    images: [{ url: "/brand/og-default.png", width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: palette.ivory };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <head>
        {/* Design tokens (lib/design/tokens.ts) as CSS variables */}
        <style id="tnc-tokens" dangerouslySetInnerHTML={{ __html: tokensCss() }} />
        {/* Vector favicon (app/favicon.svg); PNG sizes come from app/icon.tsx */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className="grain min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
