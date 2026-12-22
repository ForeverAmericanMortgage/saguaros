import type { MetadataRoute } from 'next';

// Private pages are not listed here on purpose: Google has to open them to see that they are noindex.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: 'https://scottsdaleolympiad.com/sitemap.xml' };
}
