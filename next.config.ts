import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Only these addresses may load on the site. A missing one fails silently for visitors, so after any change
// check in a browser that the videos, the map and the Analytics requests (g/collect) still go through.
// - Analytics: *.analytics.google.com does not cover analytics.google.com, so both are listed
// - challenges.cloudflare.com: the contact form's bot check (Turnstile), used when its keys are set
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://www.google.co.in",
  "font-src 'self' data:",
  "media-src 'self' https://media.thefurn.co",
  "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com https://www.google.co.in https://*.g.doubleclick.net",
  "frame-src https://www.google.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// HTTPS is already enforced by Vercel (Strict-Transport-Security), so it isn't set here
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  cacheComponents: true,
  // Dev only: let phones and tablets on the same Wi-Fi open the dev server (e.g. http://192.168.1.7:3800)
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  partialPrefetching: true,
  experimental: { agentUpgrade: "security" },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      { source: "/about", destination: "/studio", permanent: true },
      // No city pages: everything about the studio and the cities we work in lives on /studio (301, Dec 2026)
      { source: "/surat", destination: "/studio", statusCode: 301 },
      { source: "/modular-furniture-surat", destination: "/studio", statusCode: 301 },
      { source: "/interior-designers-surat", destination: "/studio", statusCode: 301 },
      { source: "/works/studio-furn", destination: "/studio", statusCode: 301 },
      // Guides became the blog (Dec 2026)
      { source: "/guides", destination: "/blog", statusCode: 301 },
      { source: "/guides/:slug", destination: "/blog/:slug", statusCode: 301 },
      // One name for the whole-home service (Dec 2026)
      { source: "/services/complete-interiors", destination: "/services/whole-home", statusCode: 301 },
      // Dining & crockery is no longer a separate service (Dec 2026)
      { source: "/services/dining-crockery", destination: "/services", statusCode: 301 },
      // Old Framer project names that were duplicates of the Drive projects
      { source: "/works/aestra", destination: "/works/statuario-blanc", permanent: true },
      { source: "/works/noir-arc", destination: "/works/torrent-grey", permanent: true },
      { source: "/works/ivory", destination: "/works/vapour-mist", permanent: true },
      { source: "/works/globcon-oasis", destination: "/works/honed-aggregate", permanent: true },
      // Original project names, renamed November 2026
      { source: "/works/pcube", destination: "/works/graphite-monolith", permanent: true },
      { source: "/works/timber-arch", destination: "/works/cashmere-oak", permanent: true },
      { source: "/works/avadh-ayuska", destination: "/works/amber-travertine", permanent: true },
      { source: "/works/casa-rivera", destination: "/works/torrent-grey", permanent: true },
      { source: "/works/snowera", destination: "/works/statuario-blanc", permanent: true },
      { source: "/works/palladium", destination: "/works/titanium-marquina", permanent: true },
      { source: "/works/globcon", destination: "/works/honed-aggregate", permanent: true },
      { source: "/works/greenopolish", destination: "/works/sage-calacatta", permanent: true },
      { source: "/works/setu-villa", destination: "/works/ochre-plinth", permanent: true },
      { source: "/works/atmosphere", destination: "/works/vapour-mist", permanent: true },
      { source: "/works/shreepad", destination: "/works/ivory-heritage", permanent: true },
      { source: "/works/gokuldham", destination: "/works/laurent-noir", permanent: true },
    ];
  },
  turbopack: {
    // Swap Next's polyfills for a slimmer file: modern browsers don't need most of them (see polyfills.js)
    resolveAlias: {
      "next/dist/build/polyfills/polyfill-module": "./polyfills.js",
      // Next imports it by a relative path from next/dist/client/app-globals.js
      "../build/polyfills/polyfill-module": "./polyfills.js",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
