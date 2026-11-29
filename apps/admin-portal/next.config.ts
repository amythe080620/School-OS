import type { NextConfig } from "next";

// Where /api/* is proxied to. Local dev runs apps/api on port 3200; a
// deployed admin-portal sets API_PROXY_URL to the deployed apps/api origin
// (e.g. https://school-os-api.vercel.app). Read at build time.
const apiProxyUrl = (process.env.API_PROXY_URL ?? "http://localhost:3200").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
