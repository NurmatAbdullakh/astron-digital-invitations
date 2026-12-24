import type { NextConfig } from "next";

// Payment pages are reached by top-level navigation (not governed by CSP); form-action
// is listed for providers that post back. Next.js needs inline scripts/styles without a nonce setup.
const contentSecurityPolicy = [
  "default-src 'self'",
  // telegram.org serves the Mini App bridge script.
  "script-src 'self' 'unsafe-inline' https://telegram.org",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.paycom.uz https://checkout.test.paycom.uz https://my.click.uz",
  "object-src 'none'",
].join("; ");

// Telegram Web shows Mini Apps in an iframe. Browsers that support frame-ancestors ignore
// X-Frame-Options, which stays as the fallback for old ones. /admin is never framable.
const miniAppPolicy = contentSecurityPolicy.replace("frame-ancestors 'none'", "frame-ancestors https://web.telegram.org");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Sent only over HTTPS by browsers; Nginx terminates TLS in production.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Later entries override the same header.
      { source: "/((?!admin).*)", headers: [{ key: "Content-Security-Policy", value: miniAppPolicy }] },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
