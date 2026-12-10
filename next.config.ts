import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Qualité d'affichage de toutes les images (75 par défaut dans Next.js).
    // Toute image sans réglage précis est servie en qualité 90.
    qualities: [90],
  },
  // Ancienne adresse de la carte "All", devenue "Key Arts".
  async redirects() {
    return [
      { source: "/concept-art/all", destination: "/concept-art/key-arts", permanent: true },
      { source: "/fr/concept-art/all", destination: "/fr/concept-art/key-arts", permanent: true },
    ];
  },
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
