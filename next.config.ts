import type { NextConfig } from "next";

// Everything the media-kit PDF needs at runtime: our fonts, the cover photo, and pdfkit's built-in
// font files, which it loads by a path Next's file tracing doesn't follow (it starts every document in Helvetica).
const PDF_FILES = ["./lib/media-kit/fonts/**/*", "./public/images/library/img-1421.jpg", "./node_modules/pdfkit/js/standard-fonts/*.cjs", "./node_modules/pdfkit/js/standard-fonts/chunks/*.cjs"];

const nextConfig: NextConfig = {
  // The idea engine reads the brand files at runtime; ship them with that function.
  outputFileTracingIncludes: {
    "/api/admin/ideas": ["./BRAND.md", "./content/brand/**/*"],
    // Brand outreach reads the brand files and media kit, and draws the media-kit PDF (fonts + cover photo).
    "/api/admin/outreach/**/*": ["./BRAND.md", "./content/brand/**/*", "./content/media-kit.json", ...PDF_FILES],
    "/api/cron/outreach": PDF_FILES,
    "/media-kit.pdf": PDF_FILES,
  },
  // react-pdf ships its own font and layout engines; leave it to Node rather than bundling it.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Browsers and crawlers still ask for /favicon.ico; serve the generated PNG icon.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon/32" }];
  },
};

export default nextConfig;
