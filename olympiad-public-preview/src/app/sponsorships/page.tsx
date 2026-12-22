import type { Metadata } from 'next';
import Layout from '../olympiad/layout';
import OlympiadHub from '../olympiad/OlympiadHub';
import { pageMetadata } from '../olympiad/pages';

// Hidden from search until 2027 prices are set, so Google does not quote 2026 ones. Then remove index: false
// and add the page to the sitemap.
export const metadata: Metadata = pageMetadata({
  title: 'Sponsorships and fundraising | Scottsdale Olympiad 2027',
  description: 'Put your company’s name on a game, a shirt or the big screen, and explore the ways your team can raise money for Arizona children’s charities.',
  path: '/sponsorships',
  index: false,
});

export default function Page() { return <Layout><OlympiadHub page="fundraising"/></Layout>; }
