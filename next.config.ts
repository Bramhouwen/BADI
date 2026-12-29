import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  experimental: {
    // Recipe import sends up to four compressed screenshots at once (Vercel allows 4.5 MB per request).
    serverActions: { bodySizeLimit: "4mb" },
  },
  partialPrefetching: true,
  // The Weekrad and World of Badi are gone: old links in notifications and pushes land on home.
  redirects() {
    return [
      { source: "/wheel/:path*", destination: "/", permanent: false },
      { source: "/wereld/:path*", destination: "/", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
