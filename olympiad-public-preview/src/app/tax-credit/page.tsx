import type { Metadata } from 'next';
import Layout from '../olympiad/layout';
import OlympiadHub from '../olympiad/OlympiadHub';
import { pageMetadata } from '../olympiad/pages';

export const metadata: Metadata = pageMetadata({
  title: 'Arizona charitable tax credit 2026: help your Olympiad team',
  description: 'Give up to $506 single or $1,009 married filing jointly and take it off the Arizona income tax you owe. See 2026 limits, the April 15, 2027 deadline and what your team could raise.',
  path: '/tax-credit',
});

export default function Page() { return <Layout><OlympiadHub page="tax-credit"/></Layout>; }
