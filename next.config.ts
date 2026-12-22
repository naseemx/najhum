import type { NextConfig } from "next";

let r2PublicUrl: URL | undefined;
if (process.env.R2_PUBLIC_URL) {
  try {
    const raw = process.env.R2_PUBLIC_URL.trim();
    if (raw) {
      const formatted = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
      r2PublicUrl = new URL(formatted);
    }
  } catch {
    r2PublicUrl = undefined;
  }
}

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: { '/api/contact': ['./public/logo/najhum-logo.png'] },
  async headers() {
    // Change the URL whenever the bytes of a versioned image change.
    const immutable = ["/logo/v1/:path*", "/logo/logo.v1.webp", "/logo/logo.v1.png", "/og-image.v1.png", "/og-image.v2.png",
      "/home-hero/three-r128.js", "/home-hero/city-:device.v1.webp", "/home-hero/world-map.v1.svg"].map(source => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }));
    // Unversioned marks can be replaced in place. Revalidate after one day.
    const marks = ["logos", "platforms", "iogreen"].map(folder => ({
      source: `/home-hero/${folder}/:path*`,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    }));
    const security = [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Content-Security-Policy', value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://challenges.cloudflare.com", // Allow Three.js CDNs and Cloudflare Turnstile
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // Tailwind and Google Fonts require unsafe-inline
      "img-src 'self' data: https: blob:",
      "media-src 'self' https: blob:",
      "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://challenges.cloudflare.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' data: blob: https://challenges.cloudflare.com https://*.challenges.cloudflare.com https://*.cloudflare.com",
      "worker-src 'self' blob: https://challenges.cloudflare.com",
      "frame-ancestors 'self'",
    ].join('; ') },
    ];
    return [{ source: '/:path*', headers: security }, ...immutable, ...marks];
  },
  async rewrites() {
    // Keep public URLs intact. Only filtered/paginated views need request-time HTML.
    const filters = {
      products: ['q', 'cat', 'filters'],
      solutions: ['q'],
      blogs: ['q', 'category', 'page'],
    };
    return {
      beforeFiles: Object.entries(filters).flatMap(([section, keys]) =>
        keys.map(key => ({
          source: '/' + section,
          has: [{ type: 'query' as const, key }],
          destination: '/listing-query/' + section,
        })),
      ),
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/platforms", destination: "/", permanent: false },
      { source: "/platfoms", destination: "/", permanent: false },
      { source: "/images/elvotics/:path*", destination: "/images/evoltics/:path*", permanent: true },
      { source: "/images/evoltics/cpmsDahsboard.jpeg", destination: "/images/evoltics/cpms-dashboard.jpeg", permanent: true },
      { source: "/images/iotrics/dashboardiortics.webp", destination: "/images/iotrics/dashboard-iotrics.webp", permanent: true },
      { source: "/images/cropify/:path*", destination: "/images/cropifai/:path*", permanent: true },
      { source: "/images/cropifai/dashboardcropify.webp", destination: "/images/cropifai/dashboard-cropifai.webp", permanent: true },
      { source: "/images/performancce.webp", destination: "/images/performance.webp", permanent: true },
      { source: "/logo/elvotics_logo/:path*", destination: "/logo/evoltics/:path*", permanent: true },
    ];
  },
  images: {
    minimumCacheTTL: 30 * 24 * 60 * 60,
    remotePatterns: [
      ...(r2PublicUrl ? [{
        protocol: r2PublicUrl.protocol.replace(':', '') as 'http' | 'https',
        hostname: r2PublicUrl.hostname,
        port: r2PublicUrl.port,
        pathname: `${r2PublicUrl.pathname.replace(/\/$/, '')}/**`,
      }] : []),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
