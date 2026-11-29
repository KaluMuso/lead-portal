/** @type {import('next').NextConfig} */

// Security headers applied to every route. A Content-Security-Policy is
// intentionally NOT set: Next's inline hydration scripts, framer-motion/Recharts
// inline styles, the Calendly embed and react-pdf would all need a nonce-based
// policy that can't be verified without a browser-level test, and a wrong CSP
// silently breaks the public lead page. frame-ancestors is covered by
// X-Frame-Options instead.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // @react-pdf/renderer ships ESM with native node deps. We load it lazily on
  // the client via `import("@react-pdf/renderer")` inside the PDF download
  // click handler (its `react-reconciler` doesn't play well with React 19 if
  // mounted at page render time), and server-side it's loaded inside the
  // admin PDF route. transpilePackages makes webpack handle its ESM
  // resolution gracefully on both compilations.
  transpilePackages: ["@react-pdf/renderer"],
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion", "recharts"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
      {
        source: "/lead/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

module.exports = nextConfig;
