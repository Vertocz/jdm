// next.config.ts
import type { NextConfig } from "next";

// PWA : l'installation sur l'écran d'accueil repose sur public/manifest.json.
// Le plugin @ducanh2912/next-pwa a été retiré : il dépend de webpack et ne
// générait plus aucun service worker depuis le passage à Turbopack (Next 16).
// public/sw.js est un service worker minimal qui se désinstalle : il nettoie
// les navigateurs qui auraient gardé un ancien service worker.

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Valeurs publiques, intégrées au code du navigateur (lib/analytics.ts).
  // Ne jamais ajouter de secret ici.
  env: {
    POSTHOG_PROJECT_TOKEN: process.env.POSTHOG_PROJECT_TOKEN ?? "",
    POSTHOG_HOST: process.env.POSTHOG_HOST ?? "",
  },

  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },

  images: {
    // Les photos viennent de Wikimedia Commons, servies telles quelles.
    unoptimized: true,
  },
};

export default nextConfig;
