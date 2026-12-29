import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { pilotConfiguration } from '../../pilot/server';

export const dynamic = 'force-dynamic';

// The internal hub posts Olympiad orders here. This only passes them on: the database checks the key,
// refuses buyer details, and ignores everything while its own switch is off.
export async function POST(request: Request) {
  const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  const key = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') || '')?.[1];
  if (!key) return reply({ error: 'Not allowed.' }, 401);
  const { url, key: publishableKey, configured } = pilotConfiguration();
  if (!configured) return reply({ error: 'Not configured.' }, 503);
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.orders) || body.orders.length > 200) return reply({ error: 'Send up to 200 orders.' }, 400);
  const client = createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await client.rpc('receive_squarespace_orders', { p_key: key, p_orders: body.orders });
  if (error) {
    if (error.code !== '42501') console.error('Squarespace orders were refused', error.code);
    return reply({ error: 'The orders were not accepted.' }, error.code === '42501' ? 401 : 502);
  }
  return reply(data);
}
