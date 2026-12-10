import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The idea engine reads the brand files at runtime; ship them with that function.
  outputFileTracingIncludes: {
    "/api/admin/ideas": ["./BRAND.md", "./content/brand/**/*"],
  },
  // Browsers and crawlers still ask for /favicon.ico; serve the generated PNG icon.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon/32" }];
  },
};

export default nextConfig;
