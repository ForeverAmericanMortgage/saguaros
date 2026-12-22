import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/tax-credit', '/team-guide', '/olympiad/privacy', '/olympiad/terms'].map(path => ({ url: `https://scottsdaleolympiad.com${path}` }));
}
