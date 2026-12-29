import { NextResponse } from 'next/server';
import { allowedOrigin, pilotClient } from '../../pilot/server';
import { chairmanAccess } from '../../auth/chairman-access';
import { suggestReferrals, type PastAccount } from '../../referral-model';

export const dynamic = 'force-dynamic';
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie, Origin' } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Client = Awaited<ReturnType<typeof pilotClient>>;

async function activeTeams(client: Client) {
  const { data: event, error: eventError } = await client.from('event_editions').select('id').eq('year', 2027).single();
  if (eventError) throw eventError;
  const [{ data: teams, error }, { data: reviews, error: reviewError }] = await Promise.all([
    client.from('teams').select('id,team_name,company_name').eq('event_id', event.id).limit(1000),
    client.from('team_reviews').select('team_id').eq('status', 'declined'),
  ]);
  if (error || reviewError) throw error || reviewError;
  const declined = new Set((reviews ?? []).map(review => review.team_id));
  return (teams ?? []).filter(team => !declined.has(team.id)).map(team => ({ id: String(team.id), name: String(team.team_name), company: String(team.company_name) }));
}

export async function GET() {
  try {
    const client = await pilotClient();
    const access = await chairmanAccess(client);
    if (!access.ok) return reply({ error: 'Sign in with your chairman Google account.' }, access.status);
    const [teams, { data: assigned, error: assignedError }, { data: members, error: memberError }, { data: accounts, error: accountError }] = await Promise.all([
      activeTeams(client),
      client.from('team_member_attributions').select('team_id').not('member_id', 'is', null),
      client.from('club_member_references').select('id,name').eq('active', true),
      client.from('returning_team_accounts').select('business_name,aliases,history,source_contacts,contact_name,assigned_to,linked_team_id').limit(2500),
    ]);
    if (assignedError || memberError || accountError) throw assignedError || memberError || accountError;
    const credited = new Set((assigned ?? []).map(row => row.team_id));
    return reply({ suggestions: suggestReferrals(teams.filter(team => !credited.has(team.id)), (accounts ?? []) as PastAccount[], members ?? []) });
  } catch { return reply({ error: 'Suggestions could not be loaded.' }, 503); }
}

export async function POST(request: Request) {
  if (!allowedOrigin(request)) return reply({ error: 'Use the chairman website to confirm a referral.' }, 403);
  try {
    const client = await pilotClient();
    const access = await chairmanAccess(client);
    if (!access.ok) return reply({ error: 'Sign in with your chairman Google account.' }, access.status);
    const body = await request.json().catch(() => null);
    if (!uuid.test(body?.team_id ?? '') || !uuid.test(body?.member_id ?? '')) return reply({ error: 'Choose a team and a club member.' }, 400);
    const { data: { user } } = await client.auth.getUser();
    if (!user) return reply({ error: 'Sign in with your chairman Google account.' }, 401);
    const [teams, { data: member, error: memberError }] = await Promise.all([
      activeTeams(client),
      client.from('club_member_references').select('id,name').eq('id', body.member_id).eq('active', true).maybeSingle(),
    ]);
    if (memberError) throw memberError;
    if (!member || !teams.some(team => team.id === body.team_id)) return reply({ error: 'That team or member is no longer available. Refresh and try again.' }, 404);
    // Fill an empty referral only. One the captain or another organizer saved meanwhile is never replaced.
    const row = { member_id: member.id, updated_by: user.id };
    const { error } = await client.from('team_member_attributions').insert({ team_id: body.team_id, ...row });
    if (error?.code === '23505') {
      const { data: saved, error: updateError } = await client.from('team_member_attributions').update({ ...row, updated_at: new Date().toISOString() }).eq('team_id', body.team_id).is('member_id', null).select('team_id').maybeSingle();
      if (updateError) throw updateError;
      if (!saved) return reply({ error: 'This team already has a referring member. Refresh to see it.' }, 409);
    } else if (error) throw error;
    return reply({ ok: true, member });
  } catch { return reply({ error: 'That referral could not be saved. Please try again.' }, 503); }
}
