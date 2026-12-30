import type { NextConfig } from "next";

// Backend origin (no trailing slash, no /api). Used by the demo proxy below.
const backendOrigin = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const nextConfig: NextConfig = {
  // Guest demo, same-origin mode: the browser talks to /demo-api/* on this site
  // and Next forwards it to the backend. The session cookie then belongs to this
  // site, so it is not "third-party" and no CORS or SameSite=None is needed.
  // Enable with NEXT_PUBLIC_DEMO_SAME_ORIGIN=true.
  async rewrites() {
    if (!backendOrigin) return [];
    return [{ source: "/demo-api/:path*", destination: `${backendOrigin}/api/:path*` }];
  },
  // Let the dev server be opened from a LAN address (HMR + dev assets).
  allowedDevOrigins: ["192.168.1.107"],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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