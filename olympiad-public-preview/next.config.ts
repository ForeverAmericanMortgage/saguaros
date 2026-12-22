import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // Short addresses for flyers, texts and QR codes.
  async redirects() {
    return [['/tax-credit', '/#tax-credit'], ['/register', '/#captain'], ['/interested', '/#interest'], ['/members', '/#members']]
      .map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async rewrites() {
    return { beforeFiles: [{ source: '/', has: [{ type: 'host', value: process.env.NODE_ENV === 'development'
      ? '(?:chairman\\.scottsdaleolympiad\\.com|chairman\\.localhost)' : 'chairman\\.scottsdaleolympiad\\.com' }],
      destination: '/olympiad/organizer' }], afterFiles: [], fallback: [] };
  },
};
export default nextConfig;
