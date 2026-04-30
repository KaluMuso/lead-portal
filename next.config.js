/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // @react-pdf/renderer ships ESM with native node deps. We dynamically import it
  // client-side via next/dynamic({ ssr: false }), and server-side it's loaded
  // lazily inside the API route. transpilePackages makes webpack handle the ESM
  // resolution gracefully on both compilations.
  transpilePackages: ["@react-pdf/renderer"],
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion", "recharts"],
  },
};

module.exports = nextConfig;
