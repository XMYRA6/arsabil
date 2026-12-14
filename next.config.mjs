import { withSentryConfig } from '@sentry/nextjs'

/** @type {import('next').NextConfig} */
const nextConfig = {
    output: "standalone",
    // LAN'daki telefon/başka cihazlardan `npm run dev:next -- -H 0.0.0.0` ile
    // test edebilmek için — Next dev sunucusu bunun dışındaki origin'lerden
    // gelen dev-only istekleri (HMR/RSC) sessizce engelliyor, sayfa asla
    // hydrate olmuyordu (yalnız dev'de etkili, prod build'i etkilemez).
    allowedDevOrigins: ['192.168.1.106', '192.168.1.110', '192.168.1.111'],
    images: {
        remotePatterns: [
            { protocol: 'https', hostname: 'res.cloudinary.com' },
        ],
    },
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
                    {
                        key: 'Content-Security-Policy',
                        value: "default-src 'self'; img-src 'self' data: blob: https://res.cloudinary.com https://*.basemaps.cartocdn.com https://*.tile.openstreetmap.org https://server.arcgisonline.com; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; connect-src 'self' blob: data: https://*.ingest.sentry.io https://*.sentry.io https://nominatim.openstreetmap.org https://api.openai.com; worker-src 'self' blob:; font-src 'self' data: https://fonts.gstatic.com; frame-ancestors 'none'",
                    },
                ],
            },
            {
                // SW dosyası ara katmanlarda (Traefik/CDN/tarayıcı HTTP önbelleği) ASLA önbelleklenmemeli:
                // tarayıcı güncellemeyi sw.js'in bayt farkıyla algılar.
                source: '/sw.js',
                headers: [
                    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
                ],
            },
        ]
    },
};

export default withSentryConfig(nextConfig, {
    silent: true,
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    sourcemaps: {
        disable: !process.env.SENTRY_AUTH_TOKEN,
        deleteSourcemapsAfterUpload: true,
    },
});
