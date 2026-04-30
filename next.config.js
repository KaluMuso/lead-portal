/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
};

module.exports = nextConfig;
