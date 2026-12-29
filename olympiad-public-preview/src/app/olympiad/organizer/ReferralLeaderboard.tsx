'use client';
import { useEffect, useState } from 'react';
import { membersWithoutTeam, rankReferrals, type ReferralSuggestion, type ReferralTeam } from '../referral-model';
import styles from './interest.module.css';
import board from './referrals.module.css';

const GOAL = 150;
const count = (n: number) => `${n} ${n === 1 ? 'team' : 'teams'}`;

/** Which club members are bringing in teams, plus past-team matches for the chairman to confirm. */
export default function ReferralLeaderboard({ active, teams, members, onConfirmed, onAccessDenied }: { active: boolean; teams: ReferralTeam[]; members: { id: string; name: string }[]; onConfirmed: (teamId: string, member: { id: string; name: string }) => void; onAccessDenied: () => void }) {
  const [suggestions, setSuggestions] = useState<ReferralSuggestion[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    let mounted = true;
    fetch('/olympiad/api/referrals', { cache: 'no-store' })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error); if (mounted) { setSuggestions(data.suggestions); setError(''); } })
      .catch(e => { if (mounted) setError(e.message || 'Suggestions could not be loaded.'); });
    return () => { mounted = false; };
  }, [active, attempt, teams]);
  const { rows, approved, credited, uncredited } = rankReferrals(teams);
  const waiting = membersWithoutTeam(members, teams);
  // Teams reviewed on this page since the suggestions loaded drop out right away.
  const open = (suggestions ?? []).filter(item => teams.some(team => team.id === item.team_id && !team.referring_club_member_id && team.approval_status !== 'declined'));
  async function confirm(item: ReferralSuggestion) {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/olympiad/api/referrals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ team_id: item.team_id, member_id: item.member_id }) });
      if (response.status === 401 || response.status === 403) { onAccessDenied(); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice(`${item.team} now counts for ${item.member_name}.`);
      onConfirmed(item.team_id, data.member);
    } catch (e) { setError(e instanceof Error && e.message ? e.message : 'That referral could not be saved. Please try again.'); }
    finally { setBusy(false); }
  }
  return <>
    <section className={`${styles.panel} ${board.board}`} aria-labelledby="referrals-title">
      <h2 id="referrals-title">Members with a team in{rows.length ? ` (${rows.length})` : ''}</h2>
      <div className={board.goal}><p><strong>{approved}</strong> of {GOAL} teams confirmed</p><progress max={GOAL} value={Math.min(GOAL, approved)} aria-label={`${approved} of ${GOAL} teams confirmed`}/><p>{count(credited)} came through a club member. {count(uncredited)} with no referral saved.</p></div>
      {rows.length ? <ul>{rows.map(row => <li key={row.member_id}>
        <div><strong>{row.name}</strong><span>{row.team_names.join(', ')}</span></div>
        <div className={board.total}><strong>{count(row.teams)}</strong><span>{row.approved === row.teams ? 'All approved' : `${row.approved} approved`}</span></div>
      </li>)}</ul> : <p>No team has a referring member yet. Members show up here when a team registers through their link or picks their name.</p>}
      <p className={board.note}>Counts every registered 2027 team except declined ones. To change a team’s member, open it under Teams.</p>
    </section>
    <section className={`${styles.panel} ${board.board}`} aria-labelledby="waiting-title">
      <h2 id="waiting-title">No team yet ({waiting.length})</h2>
      <p>{uncredited ? `${count(uncredited)} registered with no member saved, so someone here may already have one in. Check below first.` : 'Every registered team has a member saved, so this list is current.'}</p>
      {waiting.length > 0 && <p className={board.names}>{waiting.map(name => <span key={name}>{name}</span>)}</p>}
    </section>
    <section className={`${styles.panel} ${board.board}`} aria-labelledby="suggestions-title">
      <h2 id="suggestions-title">Possible referrals{suggestions ? ` (${open.length})` : ''}</h2>
      <p>These teams have no referral saved, but match a past team tied to a member. They don’t count until you confirm.</p>
      {error && <p role="alert" className={board.error}>{error} <button type="button" onClick={() => setAttempt(n => n + 1)}>Reload suggestions</button></p>}
      {notice && <p role="status" className={board.notice}>{notice}</p>}
      {!suggestions ? !error && <p role="status">Loading…</p>
        : !open.length ? <p>Nothing to confirm right now.</p>
        : <ul>{open.map(item => <li key={`${item.team_id}-${item.member_id}`}>
            <div><strong>{item.team}</strong><span>Matches {item.past_team}{item.years.length ? ` (${item.years.join(', ')})` : ''}. {item.member_name} {item.reasons.join(' and ')}.</span></div>
            <button type="button" disabled={busy} onClick={() => confirm(item)} aria-label={`Credit ${item.team} to ${item.member_name}`}>Credit {item.member_name}</button>
          </li>)}</ul>}
    </section>
  </>;
}
