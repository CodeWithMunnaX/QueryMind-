import type { NextConfig } from "next";

// When API_PROXY_TARGET is set at build time (http://querymind-backend:8000 in
// Kubernetes, https://querymind-api.onrender.com on Vercel) the Next.js server
// proxies /api/* to the backend, so the browser only ever talks to one origin
// and no CORS setup is needed. The client then calls relative /api/... paths.
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  ...(apiProxyTarget ? { env: { NEXT_PUBLIC_API_URL: "" } } : {}),
  async rewrites() {
    if (!apiProxyTarget) return [];
    return [{ source: "/api/:path*", destination: `${apiProxyTarget}/api/:path*` }];
  },
};

export default nextConfig;
