import type { NextConfig } from 'next';
// Vercel previews have no database, so they read the live site's public team list. Read-only.
const previewReads = process.env.VERCEL_ENV === 'preview' ? [
  { source: '/olympiad/api/pilot', has: [{ type: 'query' as const, key: 'action', value: 'directory' }], destination: 'https://scottsdaleolympiad.com/olympiad/api/pilot' },
  { source: '/olympiad/api/public-logo', destination: 'https://scottsdaleolympiad.com/olympiad/api/public-logo' },
] : [];
const nextConfig: NextConfig = {
  // Short addresses for flyers, texts and QR codes.
  async redirects() {
    return [['/register', '/#captain'], ['/interested', '/#interest'], ['/members', '/#members'], ['/guide', '/team-guide'], ['/sponsor', '/sponsorships']]
      .map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  // Only the public site belongs in search. Previews, the chairman portal, private links and APIs stay out.
  async headers() {
    const headers = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return [
      { source: '/:path*', missing: [{ type: 'host' as const, value: 'scottsdaleolympiad.com' }], headers },
      ...['/olympiad/invite', '/olympiad/join', '/olympiad/auth/:path*', '/olympiad/api/:path*'].map(source => ({ source, headers })),
    ];
  },
  async rewrites() {
    return { beforeFiles: [{ source: '/', has: [{ type: 'host', value: process.env.NODE_ENV === 'development'
      ? '(?:chairman\\.scottsdaleolympiad\\.com|chairman\\.localhost)' : 'chairman\\.scottsdaleolympiad\\.com' }],
      destination: '/olympiad/organizer' }, ...previewReads], afterFiles: [], fallback: [] };
  },
};
export default nextConfig;
