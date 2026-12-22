'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { EVENT } from '../event';
import Countdown from './Countdown';
import GameDay from './GameDay';
import PopAShot from './PopAShot';
import SuitUp from './SuitUp';
import { CountUp, useFirstView } from './motion';
import { entryCount, pastCompanies, raised2026 } from './history';
import InterestForm from './InterestForm';
import styles from './home.module.css';

type Destination = 'captain' | 'teams' | 'tax-credit' | 'fundraising' | 'impact' | 'guide' | 'leaderboard' | 'members';
type Team = { id: string; slug: string; company: string; logo_url?: string };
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
  const [paused, setPaused] = useState(false);
  const [fieldSeen, setFieldSeen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  useFirstView(field, () => setFieldSeen(true));
  const [teams, setTeams] = useState<Team[] | null>(null);
  useEffect(() => {
    let mounted = true;
    fetch('/olympiad/api/pilot?action=directory').then(r => r.ok ? r.json() : Promise.reject()).then(data => { if (mounted) setTeams(data.teams ?? []); }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const count = teams?.length ?? 0;
  const progress = fieldSeen ? Math.min(100, count / EVENT.teamGoal * 100) : 0;
  return <main className={styles.home}>
    <section className={styles.hero}>
      <h1 aria-label="Rally for the Valley."><span aria-hidden="true">{['Rally', 'for'].map((word, i) => <b key={word} style={{ '--i': i } as React.CSSProperties}><i>{word}</i></b>)} <em style={{ '--i': 2 } as React.CSSProperties}><i>the Valley.</i></em></span></h1>
      <Image className={styles.stadium} src="/olympiad/stadium-cutout.webp" alt="Teams in blue shirts throwing footballs at a net on the field at Scottsdale Stadium" width={2100} height={1300} priority sizes="(max-width:860px) 190vw, 100vw"/>
      <svg className={styles.ball} viewBox="0 0 60 36" aria-hidden="true"><path d="M2 18C12 2 48 2 58 18C48 34 12 34 2 18Z" fill="#7a3418"/><path d="M2 18C12 34 48 34 58 18C48 25 12 25 2 18Z" fill="#54210d"/><path d="M12 9V27M48 9V27" stroke="#fff" strokeWidth="3"/><path d="M22 13H38M25 10V16M30 10V16M35 10V16" stroke="#fff" strokeWidth="2"/></svg>
      <div className={styles.score}>
        <p className={styles.when}><strong>{EVENT.dateLong}</strong><span>{EVENT.venue}. Field games with your coworkers, against other Valley companies, for Arizona’s kids.</span></p>
        <Countdown/>
        <div className={styles.actions}><button className={styles.gold} onClick={() => onNavigate('captain')}>Register your team</button><a className={styles.outline} href="#interest">I’m interested</a></div>
      </div>
    </section>

    <section className={styles.ribbon} aria-label="Companies that played in 2026" data-paused={paused || undefined}>
      <div><ul>{pastCompanies.map(company => <li key={company.name}>{company.name}</li>)}</ul><ul aria-hidden="true">{pastCompanies.map(company => <li key={company.name}>{company.name}</li>)}</ul></div>
      <button onClick={() => setPaused(!paused)} aria-label={paused ? 'Play the moving list' : 'Pause the moving list'}>{paused ? '▶' : '❚❚'}</button>
    </section>

    <section className={styles.last} aria-label="2026 results">
      <p><strong><CountUp to={raised2026} prefix="$"/></strong><span>raised in 2026 for Arizona children’s charities, by {entryCount} team entries. In {EVENT.year} we’re going for {EVENT.teamGoal} teams.</span></p>
      <div className={styles.actions}><button className={styles.outline} onClick={() => onNavigate('leaderboard')}>See who raised what</button><a className={styles.link} href="/olympiad/olympiad-2027.ics" download>Add April 16 to your calendar</a></div>
    </section>

    <section className={styles.teams} aria-labelledby="teams-title">
      <div className={styles.split}>
        <h2 id="teams-title">{count ? `${count} ${count === 1 ? 'team is' : 'teams are'} on the board.` : 'The 2027 field is filling up.'}</h2>
        <p>We’re going for {EVENT.teamGoal}. Every industry is welcome, and the top fundraiser in each one takes home a cup.</p>
      </div>
      <div ref={field} className={styles.field} role="img" aria-label={count ? `${count} teams listed toward a goal of ${EVENT.teamGoal}` : `Goal: ${EVENT.teamGoal} teams`}>
        {[25, 50, 75, 100, 125].map(mark => <i key={mark} style={{ left: `${mark / EVENT.teamGoal * 100}%` }}><b>{mark}</b></i>)}
        <span style={{ width: `${progress}%` }}/>
        {count > 0 && <strong style={{ left: `${progress}%` }}>{count}</strong>}
      </div>
      {count > 0 && <ul className={styles.wall}>
        {teams!.slice(0, 23).map((team, i) => <li key={team.id} style={{ '--i': i } as React.CSSProperties}><a href={`#team/${team.slug}`} aria-label={team.company}>
          {/* eslint-disable-next-line @next/next/no-img-element -- captain uploads come from an API route */}
          {team.logo_url ? <img src={team.logo_url} alt="" loading="lazy" onLoad={e => markLightLogo(e.currentTarget)}/> : <span aria-hidden="true">{initials(team.company)}</span>}
          <small>{team.company}</small></a></li>)}
        <li><button onClick={() => onNavigate('captain')}><span aria-hidden="true">+</span><small>Your company</small></button></li>
      </ul>}
      <div className={styles.actions}><button className={styles.outline} onClick={() => onNavigate('teams')}>See all teams</button></div>
    </section>

    <GameDay onGuide={() => onNavigate('guide')}/>
    <PopAShot onRegister={() => onNavigate('captain')}/>
    <SuitUp onRegister={() => onNavigate('captain')}/>

    <section className={styles.ask} id="how-it-works" aria-labelledby="ask-title">
      <h2 id="ask-title">What you’re signing up for</h2>
      <ul>
        <li><strong>{EVENT.rosterMinimum}</strong><h3>people, at least</h3><p>Pick a captain and register now. You can fill in the roster and shirt sizes later.</p></li>
        <li><strong>$3,000</strong><h3>raised as a team</h3><p>Sponsor a game, ask your network, or use the Arizona tax credit. No payment is due when you register.</p></li>
        <li><strong>1 Friday</strong><h3>out of the office</h3><p>Cornhole, Pop-a-Shot, dodgeball and more at {EVENT.venue}. Medals for the games, cups for the fundraising.</p></li>
      </ul>
    </section>


    <section className={styles.tax} aria-labelledby="tax-title">
      <div><h2 id="tax-title">Your Arizona taxes can go to Arizona’s kids.</h2><p>Give to the Saguaros’ charity, then take the same amount off the Arizona income tax you owe. Six teammates giving the 2026 single-filer maximum adds up to more than the $3,000 team minimum.</p><button className={styles.gold} onClick={() => onNavigate('tax-credit')}>See how the tax credit works</button></div>
      <p className={styles.sum}><span>6 teammates × $506</span><strong><CountUp to={3036} prefix="$"/></strong></p>
    </section>

    <section className={styles.interest} id="interest" aria-labelledby="interest-title" tabIndex={-1}>
      <div><h2 id="interest-title">Not ready to register? Raise your hand.</h2><p>Leave your name and we’ll reach out with the details. It takes about 30 seconds and there’s no account to create.</p><p>Saguaros member? <button className={styles.link} onClick={() => onNavigate('members')}>Get your personal invite link</button></p></div>
      <InterestForm/>
    </section>
  </main>;
}
