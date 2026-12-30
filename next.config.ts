import type { NextConfig } from 'next'

if (!process.env.API_ORIGIN?.trim()) {
  throw new Error('API_ORIGIN is required for server-side backend access')
}

const isDevelopment = process.env.NODE_ENV === 'development'
const isProduction = process.env.NODE_ENV === 'production'
const publicApiOrigin = (() => {
  const configuredOrigin = process.env.NEXT_PUBLIC_API_ORIGIN?.trim()
  if (!configuredOrigin) return null

  const origin = new URL(configuredOrigin)
  if (origin.protocol !== 'http:' && origin.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_API_ORIGIN must use HTTP or HTTPS')
  }

  return origin.origin
})()

const contentSecurityPolicy = [
  "default-src 'self'",
  // The lazy PDF layout engine compiles bundled WebAssembly, not arbitrary JavaScript.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDevelopment ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://assets.markcalthers.com https://res.cloudinary.com https://www.google-analytics.com https://www.googletagmanager.com https://upload.wikimedia.org https://global.ariseplay.com https://arikair.com https://www.businesslist.com.ng https://www.nbplc.com",
  "font-src 'self' data:",
  // Yoga loads its bundled WASM from an embedded data URI; no new remote host is allowed.
  `connect-src 'self' data:${publicApiOrigin ? ` ${publicApiOrigin}` : ''} https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com`,
  "frame-src https://www.openstreetmap.org",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProduction ? ['upgrade-insecure-requests'] : []),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-XSS-Protection', value: '0' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'Origin-Agent-Cluster', value: '?1' },
  {
    key: 'Permissions-Policy',
    value: [
      'accelerometer=()',
      'browsing-topics=()',
      'camera=()',
      'geolocation=()',
      'gyroscope=()',
      'magnetometer=()',
      'microphone=()',
      'payment=()',
      'usb=()',
    ].join(', '),
  },
  ...(isProduction
    ? [{
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains; preload',
      }]
    : []),
]

const privateResponseHeaders = [
  { key: 'Cache-Control', value: 'no-store, max-age=0' },
  { key: 'Surrogate-Control', value: 'no-store' },
  { key: 'Pragma', value: 'no-cache' },
  { key: 'Expires', value: '0' },
]

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'global.ariseplay.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'arikair.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.businesslist.com.ng',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.nbplc.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/auth',
        headers: privateResponseHeaders,
      },
      {
        source: '/forgot-password',
        headers: privateResponseHeaders,
      },
      {
        source: '/reset-password',
        headers: privateResponseHeaders,
      },
      {
        source: '/verify-email',
        headers: privateResponseHeaders,
      },
      {
        source: '/accept-staff-invitation',
        headers: privateResponseHeaders,
      },
      {
        source: '/dashboard/:path*',
        headers: privateResponseHeaders,
      },
      {
        source: '/admin-center/:path*',
        headers: privateResponseHeaders,
      },
      {
        source: '/company/:path*',
        headers: privateResponseHeaders,
      },
      {
        source: '/api/backend/:path*',
        headers: privateResponseHeaders,
      },
    ]
  },
}

export default nextConfig
