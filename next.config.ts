import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content Security Policy.
 *
 * The site is fully static with no third-party scripts, fonts or calls, so
 * `default-src 'self'` is viable. External scripts are additionally pinned
 * by build-time SRI hashes (experimental.sri below). Per-request nonces
 * were rejected: they force every route dynamic and disable static/CDN
 * caching, which this static portfolio depends on — and SRI alone cannot
 * cover Next's inline flight-data scripts (verified in-browser: strict
 * `script-src 'self'` blocks hydration), so the framework's inline runtime
 * keeps `'unsafe-inline'` while every external origin stays locked to
 * `'self'`. `style-src` likewise keeps `'unsafe-inline'` for React's
 * rendered `style` attributes (custom properties and transforms).
 */
const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "media-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspHeader },
  // Transport: two years, subdomains, preload-ready. (Served over HTTPS in
  // production; browsers ignore HSTS on plain http except on localhost.)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Clickjacking defense for engines without frame-ancestors support.
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    sri: {
      algorithm: "sha384",
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Self-hosted fonts are content-stable; cache hard at the edge.
        source: "/fonts/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/cv/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
