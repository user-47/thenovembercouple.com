import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The idea engine reads the brand files at runtime; ship them with that function.
  outputFileTracingIncludes: {
    "/api/admin/ideas": ["./BRAND.md", "./content/brand/**/*"],
    // Brand outreach reads the brand files and media kit, and draws the media-kit PDF (fonts + cover photo).
    "/api/admin/outreach/**/*": ["./BRAND.md", "./content/brand/**/*", "./content/media-kit.json", "./lib/media-kit/fonts/**/*", "./public/images/library/img-1421.jpg"],
    "/api/cron/outreach": ["./lib/media-kit/fonts/**/*", "./public/images/library/img-1421.jpg"],
    "/media-kit.pdf": ["./lib/media-kit/fonts/**/*", "./public/images/library/img-1421.jpg"],
  },
  // react-pdf ships its own font and layout engines; leave it to Node rather than bundling it.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Browsers and crawlers still ask for /favicon.ico; serve the generated PNG icon.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon/32" }];
  },
};

export default nextConfig;
