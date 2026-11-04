import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sprint-raid/game"],
  // The floating dev badge covers the bottom-left of the big-screen layouts.
  devIndicators: false,
  // REST calls go through Next to the API server; Socket.IO connects to the server directly.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://localhost:4100"}/api/:path*` }];
  },
};

export default nextConfig;
