import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // apps/api is a pure backend (DEC-004) - it never renders pages for a
  // browser audience, only Route Handlers. No image/font optimization or
  // client-bundle concerns apply here the way they do for Portal apps.
};

export default nextConfig;
