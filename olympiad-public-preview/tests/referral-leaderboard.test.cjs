// Offline tests: real ranking, matching and route code with a mocked database. All names are made up.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '../src/app/olympiad');
function load(name, mocks = {}) {
  const m = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(path.join(root, name), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('module', 'exports', 'require', source)(m, m.exports, id => { if (id in mocks) return mocks[id]; throw new Error(`Unmocked ${id}`); });
  return m.exports;
}
const model = load('referral-model.ts');
const { rankReferrals, suggestReferrals, businessKey, displayMember } = model;
const id = n => `${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`;
const team = (n, member, status = 'approved') => ({ id: id(n), name: `Team ${n}`, company: `Company ${n}`, approval_status: status, referring_club_member_id: member, referring_club_member_name: member });
const account = extra => ({ business_name: 'Acme Roofing', aliases: [], history: [{ year: 2026, team_name: 'Acme', note: '' }], source_contacts: [], contact_name: '', assigned_to: '', linked_team_id: null, ...extra });
const members = [{ id: 'a', name: 'Alex Stone' }, { id: 'b', name: 'Blake Rivers (P)' }];
const acme = [{ id: 't1', name: 'The Roofers', company: 'Acme Roofing, LLC' }];

test('ranks by registered teams, shares ties and leaves out declined teams', () => {
  const result = rankReferrals([team(1, 'Zed Lane'), team(2, 'Zed Lane', 'pending'), team(3, 'Amy Hill'), team(4, 'Bo Dunn', 'needs_changes'), team(5, 'Amy Hill', 'declined'), team(6, null)]);
  assert.deepEqual(result.rows.map(row => [row.rank, row.name, row.teams, row.approved]), [[1, 'Zed Lane', 2, 1], [2, 'Amy Hill', 1, 1], [2, 'Bo Dunn', 1, 0]]);
  assert.deepEqual([result.registered, result.approved, result.credited, result.uncredited], [5, 3, 4, 1]);
});
test('a team credited to a retired member still counts', () => assert.equal(rankReferrals([{ ...team(1, 'x'), referring_club_member_name: '' }]).rows[0].name, 'Member no longer on the list'));
test('no teams gives an empty board', () => assert.deepEqual(rankReferrals([]), { rows: [], registered: 0, approved: 0, credited: 0, uncredited: 0 }));
test('names compare without suffixes or punctuation, and very short names never match', () => {
  assert.equal(businessKey('The Acme Roofing, LLC'), businessKey('acme roofing'));
  assert.equal(businessKey('A&B Co'), businessKey('A and B Co'));
  assert.equal(businessKey('AB'), ''); assert.equal(businessKey('Inc'), '');
  assert.equal(displayMember('Blake Rivers (P)'), 'Blake Rivers');
});
test('suggests a member tied to the matching past team by owner, contact or record note', () => {
  assert.deepEqual(suggestReferrals(acme, [account({ assigned_to: 'alex stone' })], members), [{ team_id: 't1', team: 'The Roofers', member_id: 'a', member_name: 'Alex Stone', past_team: 'Acme Roofing', years: [2026], reasons: ['handles outreach to this business'] }]);
  assert.equal(suggestReferrals(acme, [account({ source_contacts: [{ name: 'Blake Rivers', email: 'x@example.com' }] })], members)[0].member_id, 'b');
  assert.equal(suggestReferrals(acme, [account({ history: [{ year: 2024, team_name: 'Acme', note: 'Liaison: Alex Stone' }] })], members)[0].member_id, 'a');
});
test('matches aliases and past team names, but not partial names', () => {
  const tied = { business_name: 'Something Else', assigned_to: 'Alex Stone', history: [] };
  assert.equal(suggestReferrals(acme, [account({ ...tied, aliases: ['Acme Roofing'] })], members).length, 1);
  assert.equal(suggestReferrals(acme, [account({ ...tied, history: [{ year: 2025, team_name: 'The Roofers' }] })], members).length, 1);
  assert.equal(suggestReferrals(acme, [account({ ...tied, business_name: 'Acme' })], members).length, 0);
  assert.equal(suggestReferrals(acme, [account({ assigned_to: 'Alex' })], members).length, 0);
  assert.equal(suggestReferrals(acme, [account({})], members).length, 0);
});
test('a saved link decides the past team, whatever the names say', () => {
  const tied = { assigned_to: 'Alex Stone' };
  assert.equal(suggestReferrals(acme, [account({ ...tied, linked_team_id: 'other' })], members).length, 0);
  assert.equal(suggestReferrals(acme, [account({ ...tied, business_name: 'Renamed', history: [], linked_team_id: 't1' })], members).length, 1);
});
test('suggestions never carry contact details', () => {
  const text = JSON.stringify(suggestReferrals(acme, [account({ assigned_to: 'Alex Stone', contact_name: 'Private Captain', contact_email: 'captain@example.com', source_contacts: [{ name: 'Private Captain', email: 'captain@example.com', phone: '6025550100' }] })], members));
  assert.doesNotMatch(text, /Private Captain|captain@|6025550100/);
});

function route({ access = { ok: true, status: 200 }, origin = true, row = null, accounts = [], declined = [] } = {}) {
  const writes = [], state = { row };
  const tables = { event_editions: { id: 'e' }, teams: [{ id: id(1), team_name: 'The Roofers', company_name: 'Acme Roofing' }], team_reviews: declined.map(team_id => ({ team_id })), club_member_references: [{ id: id(9), name: 'Alex Stone' }], returning_team_accounts: accounts };
  const client = { auth: { getUser: async () => ({ data: { user: { id: 'chairman' } } }) }, from(table) {
    let write = null, single = false; const filters = {};
    const run = () => {
      if (table !== 'team_member_attributions') { const data = tables[table]; return { data: single && Array.isArray(data) ? data.find(item => !filters.id || item.id === filters.id) ?? null : data, error: null }; }
      if (!write) return { data: state.row?.member_id ? [{ team_id: state.row.team_id }] : [], error: null };
      if (write.kind === 'insert') { if (state.row) return { data: null, error: { code: '23505' } }; state.row = write.value; writes.push(write); return { data: null, error: null }; }
      if (state.row.member_id !== null || filters.member_id !== null) return { data: null, error: null };
      Object.assign(state.row, write.value); writes.push(write); return { data: { team_id: state.row.team_id }, error: null };
    };
    const query = { select: () => query, limit: () => query, not: () => query, eq: (k, v) => { filters[k] = v; return query; }, is: (k, v) => { filters[k] = v; return query; },
      single: () => { single = true; return query; }, maybeSingle: () => { single = true; return query; },
      insert: value => { write = { kind: 'insert', value }; return query; }, update: value => { write = { kind: 'update', value }; return query; }, then: (ok, fail) => Promise.resolve().then(run).then(ok, fail) };
    return query;
  } };
  const api = load('api/referrals/route.ts', { 'next/server': { NextResponse: Response }, '../../pilot/server': { allowedOrigin: () => origin, pilotClient: async () => client }, '../../auth/chairman-access': { chairmanAccess: async () => access }, '../../referral-model': model });
  return { api, writes, state };
}
const post = (api, body) => api.POST(new Request('https://chairman.example.com', { method: 'POST', body: JSON.stringify(body) }));
const pick = { team_id: id(1), member_id: id(9) };

test('only the chairman can read or confirm, from the chairman site', async () => {
  const denied = route({ access: { ok: false, status: 403 } });
  assert.equal((await denied.api.GET()).status, 403);
  assert.equal((await post(denied.api, pick)).status, 403);
  const foreign = route({ origin: false });
  assert.equal((await post(foreign.api, pick)).status, 403);
  assert.equal(denied.writes.length + foreign.writes.length, 0);
});
test('suggestions cover teams with no saved referral only', async () => {
  const accounts = [account({ assigned_to: 'Alex Stone' })];
  assert.equal((await (await route({ accounts }).api.GET()).json()).suggestions.length, 1);
  assert.equal((await (await route({ accounts, row: { team_id: id(1), member_id: id(8) } }).api.GET()).json()).suggestions.length, 0);
  assert.equal((await (await route({ accounts, declined: [id(1)] }).api.GET()).json()).suggestions.length, 0);
});
test('confirming saves the member, including over a blank record', async () => {
  for (const row of [null, { team_id: id(1), member_id: null }]) {
    const { api, state } = route({ row });
    assert.equal((await post(api, pick)).status, 200);
    assert.equal(state.row.member_id, id(9)); assert.equal(state.row.updated_by, 'chairman');
  }
});
test('confirming never replaces a referral saved in the meantime', async () => {
  const { api, state, writes } = route({ row: { team_id: id(1), member_id: id(8) } });
  assert.equal((await post(api, pick)).status, 409);
  assert.equal(state.row.member_id, id(8)); assert.equal(writes.length, 0);
});
test('bad ids, unknown members and declined teams are refused', async () => {
  const { api, writes } = route();
  assert.equal((await post(api, { team_id: 'x', member_id: id(9) })).status, 400);
  assert.equal((await post(api, null)).status, 400);
  assert.equal((await post(api, { ...pick, member_id: id(7) })).status, 404);
  assert.equal((await post(route({ declined: [id(1)] }).api, pick)).status, 404);
  assert.equal(writes.length, 0);
});
test('members with no team are listed plainly, without memorial entries', () => {
  const { membersWithoutTeam } = model;
  const club = [{ id: 'm', name: 'In Memory of A Friend' }, { id: 'b', name: 'Blake Rivers (P)' }, { id: 'a', name: 'Alex Stone' }, { id: 'c', name: 'Casey Fox' }];
  const team = (member, status) => ({ id: member, name: 'T', company: 'T', approval_status: status, referring_club_member_id: member });
  assert.deepEqual(membersWithoutTeam(club, [team('a', 'pending'), team('c', 'declined')]), ['Blake Rivers', 'Casey Fox']);
});
