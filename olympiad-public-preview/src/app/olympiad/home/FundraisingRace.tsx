'use client';
import results from '../data/results-2026.json';
import { EVENT } from '../event';
import { shortTeamName, wholeDollars } from '../fundraising-model';
import { useSeen } from './motion';
import { useLive } from './useLive';
import styles from './home.module.css';

type Standing = { id: string; name: string; totalCents: number };
const rounded = (cents: number) => `~$${Math.round(cents / 100000)}K`;
const byTotal = (a: Standing, b: Standing) => b.totalCents - a.totalCents || a.name.localeCompare(b.name);
const lastYear = [...results.teams].sort(byTotal).slice(0, 5);

/** Last season's top five until the chairman turns the 2027 board on, then the live top five. */
export default function FundraisingRace({ onNavigate }: { onNavigate: (view: 'captain' | 'leaderboard') => void }) {
  const { data, updated } = useLive<{ active: boolean; teams: Standing[] }>('leaderboard');
  const bars = useSeen<HTMLOListElement>();
  const live = data?.active === true;
  const raised = live ? data.teams.reduce((sum, team) => sum + team.totalCents, 0) : 0;
  const top = live ? data.teams.filter(team => team.totalCents > 0).sort(byTotal).slice(0, 5) : lastYear;
  return <section className={styles.race} aria-labelledby="race-title">
    <div>
      {live && <p className={styles.live}><i aria-hidden="true"/>Live{updated && ` · updated ${updated}`}</p>}
      <h2 id="race-title">{live ? raised ? `${wholeDollars(raised)} raised so far.` : 'The race is on.' : 'The teams to beat.'}</h2>
      <p>{live ? 'Totals update here as donations are counted. The top fundraiser in each industry takes home a cup.' : `Last year’s top five fundraisers. The ${EVENT.year} leaderboard goes live right here when fundraising opens.`}</p>
      <div className={styles.actions}><button className={styles.gold} onClick={() => onNavigate('captain')}>Register your team</button><button className={styles.link} onClick={() => onNavigate('leaderboard')}>See the full leaderboard</button></div>
    </div>
    {top.length ? <ol ref={bars} aria-label={live ? `${EVENT.year} fundraising leaders` : `${EVENT.year - 1} fundraising leaders, rounded`}>
      {top.map((team, index) => <li key={team.id}><b aria-hidden="true">{index + 1}</b><div><span>{shortTeamName(team.name)}</span><strong>{live ? wholeDollars(team.totalCents) : rounded(team.totalCents)}</strong><i aria-hidden="true"><u style={{ width: `${Math.max(3, team.totalCents / top[0].totalCents * 100)}%` }}/></i></div></li>)}
    </ol> : <p className={styles.raceEmpty}>No donations on the board yet. The first team in takes the lead.</p>}
  </section>;
}
