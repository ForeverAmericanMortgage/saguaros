import { NextResponse } from 'next/server';
import { allowedOrigin, pilotClient, pilotConfiguration } from '../../pilot/server';
import { chairmanAccess } from '../../auth/chairman-access';
import { validateInterest } from '../../interest-model';

export const dynamic = 'force-dynamic';
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie, Origin' } });

export async function POST(request: Request) {
  if (!allowedOrigin(request)) return reply({ error: 'This form works on scottsdaleolympiad.com.' }, 403);
  if (!pilotConfiguration().configured) return reply({ error: 'The form is not connected yet.' }, 503);
  const raw = await request.text().catch(() => '');
  if (raw.length > 4096) return reply({ error: 'That is more than we need. Please shorten it.' }, 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid request.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  // Hidden field: people never see it, form bots fill it in.
  if (body.website) return reply({ ok: true });
  const checked = validateInterest(body);
  if ('error' in checked) return reply({ error: checked.error }, 400);
  try {
    const { value } = checked;
    const client = await pilotClient();
    const { error } = await client.rpc('submit_team_interest', { p_name: value.name, p_company: value.company, p_email: value.email, p_phone: value.phone, p_intent: value.intent, p_member: value.member });
    if (error) throw error;
    return reply({ ok: true }, 201);
  } catch { return reply({ error: 'We could not save that just now.' }, 503); }
}

export async function GET() {
  try {
    const client = await pilotClient();
    const access = await chairmanAccess(client);
    if (!access.ok) return reply({ error: 'Sign in with your chairman Google account.' }, access.status);
    const { data, error } = await client.from('team_interest').select('id,name,company,email,phone,intent,referring_member,created_at').eq('event_year', 2027).order('created_at', { ascending: false }).limit(500);
    if (error) throw error;
    return reply({ leads: data });
  } catch { return reply({ error: 'Interested companies could not be loaded.' }, 503); }
}
