'use client';
import { useEffect, useState, type FormEvent } from 'react';
import styles from './interest.module.css';
import desk from './fundraising.module.css';
import SquarespaceOrders from './SquarespaceOrders';
import type { SquarespaceFeed } from '../fundraising-model';

type Entry = { id: string; team_id: string; amount_cents: number; note: string; status: 'posted' | 'pending' | 'void'; created_at: string };
type Desk = { active: boolean; total_cents: number; entries: Entry[]; squarespace: SquarespaceFeed | null };
type Team = { id: string; name: string; approval_status: string; is_public: boolean };
const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100);

async function request(body?: Record<string, unknown>) {
  const response = await fetch(`/olympiad/api/pilot${body ? '' : '?action=fundraising'}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'That could not be saved. Please try again.');
  return data;
}

/** Where the chairman enters money raised and turns the public leaderboard on or off. */
export default function FundraisingDesk({ active, teams, onLiveChange }: { active: boolean; teams: Team[]; onLiveChange: (live: boolean) => void }) {
  const [data, setData] = useState<Desk | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    let mounted = true;
    request().then(next => { if (mounted) { setData(next); setError(''); } }).catch(e => { if (mounted) setError(e.message); });
    return () => { mounted = false; };
  }, [active, attempt]);
  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true); setError(''); setNotice('');
    try {
      await request(body); setNotice(done);
      try { setData(await request()); } catch { setError('Saved, but the latest totals did not load. Refresh to see them.'); }
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : 'That could not be saved. Please try again.'); return false; }
    finally { setBusy(false); }
  }
  const nameOf = (id: string) => teams.find(team => team.id === id)?.name ?? 'Team';
  const choices = teams.filter(team => team.approval_status !== 'declined').sort((a, b) => a.name.localeCompare(b.name));
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, values = new FormData(form);
    const team = String(values.get('team_id'));
    if (await run({ action: 'record-fundraising', team_id: team, amount: values.get('amount'), note: values.get('note') }, `Added to ${nameOf(team)}.`)) form.reset();
  }
  async function toggle() {
    const next = !data!.active;
    if (!window.confirm(next ? 'Show the live 2027 leaderboard on the public website now?' : 'Take the live 2027 leaderboard off the public website? Your entries stay saved.')) return;
    if (await run({ action: 'set-fundraising-live', active: next }, next ? 'The leaderboard is live on the website.' : 'The leaderboard is off the website.')) onLiveChange(next);
  }
  return <section className={`${styles.panel} ${desk.desk}`} aria-labelledby="fundraising-title">
    <h2 id="fundraising-title">Money raised{data ? `: ${money(data.total_cents)}` : ''}</h2>
    <p>Add each donation or sponsorship as it comes in. The leaderboard adds it up.</p>
    {error && <p role="alert" className={desk.error}>{error} {!data && <button type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button>}</p>}
    {notice && <p role="status" className={desk.notice}>{notice}</p>}
    {!data ? !error && <p role="status">Loading…</p> : <>
      <div className={desk.live}><p><strong>{data.active ? 'Leaderboard is live' : 'Leaderboard is not live yet'}</strong><span>{data.active ? 'Visitors see team totals within a minute of you adding them.' : 'Visitors see last year’s top five until you turn it on.'}</span></p><button type="button" disabled={busy} onClick={toggle}>{data.active ? 'Turn off' : 'Go live'}</button></div>
      {data.squarespace && (data.squarespace.enabled || data.squarespace.orders.length > 0) && <SquarespaceOrders feed={data.squarespace} teams={choices} busy={busy} money={money} nameOf={nameOf} onReview={run}/>}
      <form className={desk.form} onSubmit={add}>
        <label>Team<select name="team_id" required defaultValue=""><option value="" disabled>Choose a team</option>{choices.map(team => <option key={team.id} value={team.id}>{team.name}{team.approval_status === 'approved' && team.is_public ? '' : ' (not on the public board)'}</option>)}</select></label>
        <label>Amount<input name="amount" required inputMode="decimal" placeholder="1,000" maxLength={14}/></label>
        <label>Who it’s from, or a check or order number<input name="note" required maxLength={120} placeholder="Smith family, check 1042"/></label>
        <button disabled={busy}>{busy ? 'Saving…' : 'Add to the board'}</button>
      </form>
      <p className={desk.fine}>The note is private. Only team totals are public.</p>
      {data.entries.some(entry => entry.status === 'posted') && <ul className={desk.entries} aria-label="Latest entries">{data.entries.filter(entry => entry.status === 'posted').map(entry => <li key={entry.id}>
        <div><strong>{nameOf(entry.team_id)}</strong><span>{entry.note} · {new Date(entry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Phoenix' })}</span></div>
        <b>{money(entry.amount_cents)}</b>
        <button type="button" disabled={busy} aria-label={`Remove ${money(entry.amount_cents)} from ${nameOf(entry.team_id)}`} onClick={() => { if (window.confirm(`Take ${money(entry.amount_cents)} off ${nameOf(entry.team_id)}?`)) void run({ action: 'remove-fundraising', entry_id: entry.id }, 'Entry removed.'); }}>Remove</button>
      </li>)}</ul>}
    </>}
  </section>;
}
