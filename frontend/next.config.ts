import type { NextConfig } from "next";

// When API_PROXY_TARGET is set at build time (e.g. http://querymind-backend:8000
// inside Kubernetes), the Next.js server proxies /api/* to the backend, so the
// browser only ever talks to one origin. Build with NEXT_PUBLIC_API_URL="" in
// that case so the client calls relative /api/... paths.
const apiProxyTarget = process.env.API_PROXY_TARGET;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  async rewrites() {
    if (!apiProxyTarget) return [];
    return [{ source: "/api/:path*", destination: `${apiProxyTarget}/api/:path*` }];
  },
};

export default nextConfig;
