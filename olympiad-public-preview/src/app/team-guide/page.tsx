import type { Metadata } from 'next';
import Layout from '../olympiad/layout';
import OlympiadHub from '../olympiad/OlympiadHub';
import { pageMetadata } from '../olympiad/pages';

export const metadata: Metadata = pageMetadata({
  title: 'Team guide | Scottsdale Olympiad 2027 corporate field day',
  description: 'How to bring your company to Olympiad: build a team of six, raise $3,000 for Arizona children’s charities and compete at Scottsdale Stadium on April 16, 2027.',
  path: '/team-guide',
});

export default function Page() { return <Layout><OlympiadHub page="guide"/></Layout>; }
