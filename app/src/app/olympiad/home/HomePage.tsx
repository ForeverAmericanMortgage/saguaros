'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { EVENT, daysToGameDay } from '../event';
import { EventGallery } from '../EventGallery';
import results from '../data/results-2026.json';
import InterestForm from './InterestForm';
import styles from './home.module.css';

type Destination = 'captain' | 'teams' | 'tax-credit' | 'fundraising' | 'impact' | 'guide' | 'leaderboard' | 'members';
type Team = { id: string; slug: string; company: string; logo_url?: string };
const raised2026 = `$${Math.floor(results.reportTotalCents / 100).toLocaleString('en-US')}`;
const initials = (name: string) => name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();

// White-on-transparent logos vanish on a white tile, so those tiles get a dark background.
function markLightLogo(image: HTMLImageElement) {
  try {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, 32, 32);
    const { data } = context.getImageData(0, 0, 32, 32);
    let light = 0, visible = 0, clear = 0;
    for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) { clear++; continue; } visible++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 225) light++; }
    if (clear && visible && light / visible > .9) image.dataset.light = '';
  } catch {}
}

export default function HomePage({ onNavigate }: { onNavigate: (view: Destination) => void }) {
  const [days, setDays] = useState<number | null>(null);
  const [teams, setTeams] = useState<Team[] | null>(null);
  useEffect(() => {
    const tick = () => setDays(daysToGameDay());
    tick();
    const timer = window.setInterval(tick, 60000);
    let mounted = true;
    fetch('/olympiad/api/pilot?action=directory').then(r => r.ok ? r.json() : Promise.reject()).then(data => { if (mounted) setTeams(data.teams ?? []); }).catch(() => {});
    return () => { mounted = false; window.clearInterval(timer); };
  }, []);
  const count = teams?.length ?? 0;
  const progress = Math.min(100, count / EVENT.teamGoal * 100);
  return <main className={styles.home}>
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <h1>Rally for <em>the Valley.</em></h1>
        <p className={styles.when}><strong>{EVENT.dateLong}</strong><span>{EVENT.venue}</span></p>
        <p className={styles.lead}>One day of field games with your coworkers, against other Valley companies, for Arizona’s kids.</p>
        <div className={styles.actions}>
          <button className={styles.gold} onClick={() => onNavigate('captain')}>Register your team</button>
          <a className={styles.ghost} href="#interest">I’m interested</a>
          <a className={styles.calendar} href="/olympiad/olympiad-2027.ics" download>Add to calendar</a>
        </div>
      </div>
      <div className={styles.heroPhoto}><Image src="/olympiad/event-field.jpg" alt="Teams in blue shirts throwing footballs through a net on the field at a past Olympiad" fill priority sizes="100vw"/></div>
      <dl className={styles.board}>
        <div><dt>Days to game day</dt><dd>{days ?? '–'}</dd></div>
        <div><dt>Raised in 2026</dt><dd>{raised2026}</dd></div>
        <div><dt>Team entries in 2026</dt><dd>{results.teams.length}</dd></div>
        <div><dt>Goal for 2027</dt><dd>{EVENT.teamGoal} teams</dd></div>
      </dl>
    </section>

    <section className={styles.teams} aria-labelledby="teams-title">
      <div className={styles.split}>
        <h2 id="teams-title">{count ? `${count} ${count === 1 ? 'team is' : 'teams are'} on the board.` : 'The 2027 field is filling up.'}</h2>
        <p>We’re going for {EVENT.teamGoal}. Every industry is welcome, and the top fundraiser in each one takes home a cup.</p>
      </div>
      <div className={styles.field} role="img" aria-label={count ? `${count} teams listed toward a goal of ${EVENT.teamGoal}` : `Goal: ${EVENT.teamGoal} teams`}>
        {[25, 50, 75, 100, 125].map(mark => <i key={mark} style={{ left: `${mark / EVENT.teamGoal * 100}%` }}><b>{mark}</b></i>)}
        <span style={{ width: `${progress}%` }}/>
        {count > 0 && <strong style={{ left: `${progress}%` }}>{count}</strong>}
      </div>
      {count > 0 && <ul className={styles.wall}>
        {teams!.slice(0, 23).map(team => <li key={team.id}><a href={`#team/${team.slug}`} aria-label={team.company}>
          {/* eslint-disable-next-line @next/next/no-img-element -- captain uploads come from an API route */}
          {team.logo_url ? <img src={team.logo_url} alt="" loading="lazy" onLoad={e => markLightLogo(e.currentTarget)}/> : <span aria-hidden="true">{initials(team.company)}</span>}
          <small>{team.company}</small></a></li>)}
        <li><button onClick={() => onNavigate('captain')}><span aria-hidden="true">+</span><small>Your company</small></button></li>
      </ul>}
      <div className={styles.actions}><button className={styles.outline} onClick={() => onNavigate('teams')}>See all teams</button><button className={styles.link} onClick={() => onNavigate('leaderboard')}>2026 final standings</button></div>
    </section>

    <section className={styles.ask} id="how-it-works" aria-labelledby="ask-title">
      <h2 id="ask-title">What you’re signing up for</h2>
      <ul>
        <li><strong>{EVENT.rosterMinimum}</strong><h3>people, at least</h3><p>Pick a captain and register now. You can fill in the roster and shirt sizes later.</p></li>
        <li><strong>$3,000</strong><h3>raised as a team</h3><p>Sponsor a game, ask your network, or use the Arizona tax credit. No payment is due when you register.</p></li>
        <li><strong>1 Friday</strong><h3>out of the office</h3><p>Cornhole, Pop-a-Shot, dodgeball and more at {EVENT.venue}. Medals for the games, cups for the fundraising.</p></li>
      </ul>
    </section>

    <section className={styles.day} aria-labelledby="day-title">
      <div><h2 id="day-title">See what game day <em>looks like.</em></h2><p>Company shirts, real rivalries and a big-league field. These are from past Olympiads.</p><button className={styles.link} onClick={() => onNavigate('guide')}>Read the team guide</button></div>
      <EventGallery/>
    </section>

    <section className={styles.tax} aria-labelledby="tax-title">
      <div><h2 id="tax-title">Your Arizona taxes can go to Arizona’s kids.</h2><p>Give to the Saguaros’ charity, then take the same amount off the Arizona income tax you owe. Six teammates giving the 2026 single-filer maximum adds up to more than the $3,000 team minimum.</p><button className={styles.gold} onClick={() => onNavigate('tax-credit')}>See how the tax credit works</button></div>
      <p className={styles.sum}><span>6 teammates × $506</span><strong>$3,036</strong></p>
    </section>

    <section className={styles.interest} id="interest" aria-labelledby="interest-title" tabIndex={-1}>
      <div><h2 id="interest-title">Not ready to register? Raise your hand.</h2><p>Leave your name and we’ll reach out with the details. It takes about 30 seconds and there’s no account to create.</p><p>Saguaros member? <button className={styles.link} onClick={() => onNavigate('members')}>Get your personal invite link</button></p></div>
      <InterestForm/>
    </section>
  </main>;
}
