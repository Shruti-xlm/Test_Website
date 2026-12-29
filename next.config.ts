import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tavus/Daily audio worklets abort in dev when React Strict Mode double-mounts the embed.
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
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
