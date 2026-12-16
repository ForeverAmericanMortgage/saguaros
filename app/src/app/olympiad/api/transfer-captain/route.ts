import { NextResponse } from 'next/server';
import { chairmanAccess } from '../../auth/chairman-access';
import { chairmanOrigin } from '../../auth/chairman-proof';
import { pilotClient } from '../../pilot/server';
import * as validate from '../../pilot/validation';

function reply(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  if (!chairmanOrigin(request.headers.get('origin') ?? '', process.env.NODE_ENV !== 'production'))
    return reply({ error: 'Use the chairman portal.' }, 403);
  try {
    const client = await pilotClient();
    const access = await chairmanAccess(client);
    if (!access.ok) return reply({ error: 'Sign in as chairman again.' }, access.status);
    const body = await request.json();
    const confirm = body?.action === 'confirm';
    if ((!confirm && body?.action !== 'preview') ||
        (confirm && (typeof body.confirmation !== 'string' || !/^[a-f0-9]{32}$/.test(body.confirmation))))
      return reply({ error: 'Review the transfer first.' }, 400);
    const { data, error } = await client.rpc('chairman_transfer_captain', {
      p_team: validate.uuid(body.team), p_current: validate.email(body.current),
      p_email: validate.email(body.email), p_name: validate.captainName({ captain_name: body.name }),
      p_phone: validate.phone(body.phone, true), p_confirmation: confirm ? body.confirmation : null,
    });
    if (error?.code === '42501') return reply({ error: 'Chairman access required.' }, 403);
    if (error || !data) throw new Error();
    return reply(data, data.error ? 409 : 200);
  } catch (error) {
    if (error instanceof validate.PilotInputError) return reply({ error: error.message }, 400);
    return reply({ error: 'Could not verify the result. Refresh the team before retrying.' }, 503);
  }
}
