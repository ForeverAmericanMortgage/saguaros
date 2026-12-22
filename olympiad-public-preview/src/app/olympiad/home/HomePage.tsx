'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { EVENT } from '../event';
import InterestForm from './InterestForm';
import styles from './home.module.css';

type Destination = 'captain' | 'signin' | 'teams';
type Team = { id: string; slug: string; company: string; logo_url?: string };
const ticketUrl = 'https://www.saguaros.com/olympiad-sponsorships-tickets';
// Rounded on purpose: this page introduces the event, the leaderboard keeps the exact results.
const record = [['25+ years', 'of Valley companies competing'], ['~100 teams', 'took part last year'], ['~$700,000', 'raised through last year’s event'], ['$2 million+', 'raised by The Saguaros last year']];
const day = [
  { title: 'Compete', body: 'Dodgeball, cornhole, Pop-a-Shot and more. Your team rotates through the games and plays for medals.', src: '/olympiad/event-2026-2.jpg', alt: 'Two players shooting basketballs at a Pop-a-Shot game on the field', position: '60% 50%' },
  { title: 'Celebrate', body: 'Live music, local vendors on the field and a beer garden. Friends and coworkers can come just to cheer.', src: '/olympiad/event-2026-1.jpg', alt: 'Eight teammates with their arms around each other on the stadium grass', position: '50% 60%' },
  { title: 'Give back', body: 'The money your team raises goes to children’s charities right here in Arizona.', src: '/olympiad/event-field.jpg', alt: 'Teams in blue shirts throwing footballs at a net on the stadium field', position: '22% 70%' },
];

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
  const [teams, setTeams] = useState<Team[] | null>(null);
  useEffect(() => {
    let mounted = true;
    fetch('/olympiad/api/pilot?action=directory').then(r => r.ok ? r.json() : Promise.reject()).then(data => { if (mounted) setTeams(data.teams ?? []); }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const count = teams?.length ?? 0;
  return <main className={styles.home}>
    <section className={styles.hero}>
      <div className={styles.pitch}>
        <p className={styles.when}><strong>{EVENT.dateLong}</strong> {EVENT.venue}</p>
        <h1>The Valley’s premier corporate field day.</h1>
        <p className={styles.lead}>Rally a team of six and take on companies from across the Valley. One day of games, live music and good company, all for Arizona’s kids.</p>
        <div className={styles.actions}><button className={styles.gold} onClick={() => onNavigate('captain')}>Register your team</button><a className={styles.onPhoto} href="#how-it-works">See how it works</a></div>
      </div>
      <div className={styles.photo}><Image src="/olympiad/stadium.jpg" alt="Smiling teammates in matching red shirts holding footballs at Olympiad" fill priority sizes="(max-width:860px) 100vw, 56vw"/></div>
    </section>

    <section className={styles.record} aria-label="Olympiad track record">
      {record.map(([figure, label]) => <p key={figure}><strong>{figure}</strong>{label}</p>)}
    </section>

    <section aria-labelledby="what-title">
      <div className={styles.intro}><h2 id="what-title">What is Olympiad?</h2><p>For more than 25 years, Valley businesses have come together for one day of friendly competition. In 2027 we’re back at {EVENT.venue}, and every industry and skill level is welcome.</p></div>
      <ul className={styles.day}>{day.map(item => <li key={item.title}><div><Image src={item.src} alt={item.alt} fill sizes="(max-width:860px) 100vw, 31vw" style={{ objectPosition: item.position }}/></div><h3>{item.title}</h3><p>{item.body}</p></li>)}</ul>
      <p className={styles.credit}>Photos from past Olympiads, courtesy of The Saguaros and <a href="https://frontdoorsmedia.com/community/the-saguaros-olympiad-sets-new-fundraising-record/" target="_blank" rel="noreferrer">Frontdoors Media</a>.</p>
    </section>

    <section className={styles.steps} id="how-it-works" aria-labelledby="steps-title">
      <div className={styles.intro}><h2 id="steps-title">Team building, done for you.</h2><p>You bring the people. We take care of the stadium, the games and the shirts.</p></div>
      <ol>
        <li><h3>Register</h3><p>One person signs up as captain. No payment is due that day, and your roster can wait.</p></li>
        <li><h3>Rally your team</h3><p>Bring at least six people and raise $3,000 together. Big company? Enter as many teams as you like.</p></li>
        <li><h3>Show up and play</h3><p>Spend one Friday at the ballpark. Not playing? Come watch with a <a href={ticketUrl} target="_blank" rel="noreferrer">beer garden ticket</a>.</p></li>
      </ol>
      <button className={styles.dark} onClick={() => onNavigate('captain')}>Register your team</button>
    </section>

    <section className={styles.teams} aria-labelledby="teams-title">
      <div className={styles.intro}><h2 id="teams-title">{count ? 'Already in for 2027' : 'Join the 2027 field'}</h2><p>From local shops to national names, come one, come all.</p></div>
      {count > 0 && <ul className={styles.wall}>
        {teams!.slice(0, 24).map(team => <li key={team.id}><a href={`#team/${team.slug}`} aria-label={team.company}>
          {/* eslint-disable-next-line @next/next/no-img-element -- captain uploads come from an API route */}
          {team.logo_url ? <img src={team.logo_url} alt="" loading="lazy" onLoad={e => markLightLogo(e.currentTarget)}/> : <span aria-hidden="true">{team.company}</span>}</a></li>)}
      </ul>}
      <button className={styles.link} onClick={() => onNavigate('teams')}>See all teams</button>
    </section>

    <section className={styles.portal} aria-labelledby="portal-title">
      <div><h2 id="portal-title">Everything your team needs, in one place.</h2><p>Your team portal is where you register, build your roster, pick shirt sizes and find the details for game day.</p></div>
      <div className={styles.actions}><button className={styles.gold} onClick={() => onNavigate('captain')}>Register your team</button><button className={styles.onPhoto} onClick={() => onNavigate('signin')}>Manage my team</button></div>
    </section>

    <section className={styles.interest} id="interest" aria-labelledby="interest-title" tabIndex={-1}>
      <div><h2 id="interest-title">Have a question first?</h2><p>Leave your name and we’ll reach out. No account needed.</p></div>
      <InterestForm/>
    </section>
  </main>;
}
