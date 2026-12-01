import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browsers and crawlers still ask for /favicon.ico; serve the generated PNG icon.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon/32" }];
  },
};

export default nextConfig;
