// Who is bringing in teams, and which unassigned teams look like a past team tied to a club member.
// Name matches are only ever suggestions: nothing counts until the chairman confirms it.
export type ReferralTeam = { id: string; name: string; company: string; approval_status: string; referring_club_member_id: string | null; referring_club_member_name?: string };
export type ReferralRow = { member_id: string; name: string; rank: number; teams: number; approved: number; team_names: string[] };
export type PastAccount = { business_name: string; aliases: unknown; history: unknown; source_contacts: unknown; contact_name: string; assigned_to: string; linked_team_id: string | null };
export type ReferralSuggestion = { team_id: string; team: string; member_id: string; member_name: string; past_team: string; years: number[]; reasons: string[] };

// "(P)" is a marker on the club's checkout list, not part of the name.
export const displayMember = (name: string) => name.replace(/\s*\(P\)\s*$/i, '').trim();

export function rankReferrals(teams: ReferralTeam[]) {
  const active = teams.filter(team => team.approval_status !== 'declined');
  const groups = new Map<string, Omit<ReferralRow, 'rank'>>();
  for (const team of active) {
    const id = team.referring_club_member_id;
    if (!id) continue;
    const row = groups.get(id) ?? { member_id: id, name: displayMember(team.referring_club_member_name || '') || 'Member no longer on the list', teams: 0, approved: 0, team_names: [] };
    row.teams += 1;
    if (team.approval_status === 'approved') row.approved += 1;
    row.team_names.push(team.name);
    groups.set(id, row);
  }
  const sorted = [...groups.values()].sort((a, b) => b.teams - a.teams || a.name.localeCompare(b.name));
  // Members with the same number of teams share a place.
  const rows: ReferralRow[] = sorted.map(row => ({ ...row, team_names: row.team_names.sort((a, b) => a.localeCompare(b)), rank: sorted.findIndex(other => other.teams === row.teams) + 1 }));
  const credited = rows.reduce((sum, row) => sum + row.teams, 0);
  return { rows, registered: active.length, approved: active.filter(team => team.approval_status === 'approved').length, credited, uncredited: active.length - credited };
}

/** Members with no 2027 team of their own yet, by name. Memorial entries on the club's list are not people to ask. */
export function membersWithoutTeam(members: { id: string; name: string }[], teams: ReferralTeam[]): string[] {
  const credited = new Set(teams.filter(team => team.approval_status !== 'declined').map(team => team.referring_club_member_id));
  return members.filter(member => !credited.has(member.id) && !/^in memory of\b/i.test(member.name)).map(member => displayMember(member.name)).sort((a, b) => a.localeCompare(b));
}

export function businessKey(name: string): string {
  const key = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/^\s*the\s+/, '')
    .replace(/\b(llc|incorporated|inc|corporation|corp|ltd)\b/g, '').replace(/[^a-z0-9]/g, '');
  return key.length >= 3 ? key : '';
}
const personKey = (name: string) => displayMember(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const list = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : [];
const string = (value: unknown) => typeof value === 'string' ? value : '';

/** Reads past-team records on the server and returns names, years and reasons only, never contact details. */
export function suggestReferrals(teams: { id: string; name: string; company: string }[], accounts: PastAccount[], members: { id: string; name: string }[]): ReferralSuggestion[] {
  const people = members.map(member => ({ ...member, key: personKey(member.name) })).filter(member => member.key.includes(' '));
  const suggestions: ReferralSuggestion[] = [];
  for (const team of teams) {
    const keys = new Set([businessKey(team.name), businessKey(team.company)].filter(Boolean));
    for (const account of accounts) {
      const history = list(account.history);
      const names = [account.business_name, ...(Array.isArray(account.aliases) ? account.aliases.map(string) : []), ...history.map(entry => string(entry.team_name))];
      // A past team already linked to a different 2027 registration is spoken for.
      if (account.linked_team_id ? account.linked_team_id !== team.id : !names.some(name => keys.has(businessKey(name)))) continue;
      const owner = personKey(account.assigned_to);
      const captains = [account.contact_name, ...list(account.source_contacts).map(contact => string(contact.name))].map(personKey);
      const notes = history.map(entry => ` ${personKey(string(entry.note))} `);
      for (const member of people) {
        const reasons = [
          owner === member.key && 'handles outreach to this business',
          captains.includes(member.key) && 'was a contact for the past team',
          notes.some(note => note.includes(` ${member.key} `)) && 'is named in the past team record',
        ].filter((reason): reason is string => !!reason);
        if (!reasons.length) continue;
        const existing = suggestions.find(item => item.team_id === team.id && item.member_id === member.id);
        const years = history.map(entry => Number(entry.year)).filter(year => Number.isInteger(year) && year > 2000);
        if (existing) {
          existing.reasons = [...new Set([...existing.reasons, ...reasons])];
          existing.years = [...new Set([...existing.years, ...years])].sort((a, b) => b - a);
        } else suggestions.push({ team_id: team.id, team: team.name, member_id: member.id, member_name: displayMember(member.name), past_team: account.business_name, years: [...new Set(years)].sort((a, b) => b - a), reasons });
      }
    }
  }
  return suggestions.sort((a, b) => a.team.localeCompare(b.team) || a.member_name.localeCompare(b.member_name));
}
