'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import styles from './home.module.css';

const steps = [
  { title: 'Show up in your colors.', body: 'Pick up your team shirts, claim your spot on the grass and size up the competition.', src: '/olympiad/stadium.jpg', alt: 'Teammates in matching red shirts holding footballs at a past Olympiad', position: '50% 40%', credit: 'Olympiad archive · The Saguaros', source: 'https://www.saguaros.com/olympiad' },
  { title: 'Play everything.', body: 'Your team rotates through games like cornhole, Pop-a-Shot and dodgeball. Nobody needs to be an athlete.', src: '/olympiad/event-2026-2.jpg', alt: 'Two players shooting basketballs at a Pop-a-Shot game', position: '50% 50%', credit: '2026 · Courtesy of The Saguaros / Frontdoors', source: 'https://frontdoorsmedia.com/community/the-saguaros-olympiad-sets-new-fundraising-record/' },
  { title: 'Win two ways.', body: 'Win the games and you earn medals. Raise the most in your industry and you take home the cup.', src: '/olympiad/event-field.jpg', alt: 'Teams in blue shirts throwing footballs at a net on the stadium field', position: '20% 60%', credit: 'Olympiad archive · The Saguaros', source: 'https://www.saguaros.com/olympiad' },
  { title: 'Send kids the real prize.', body: 'The money your team raises supports Arizona children’s charities. That’s why we do all of this.', src: '/olympiad/event-2026-1.jpg', alt: 'Eight teammates with their arms around each other on the grass', position: '50% 50%', credit: '2026 · Courtesy of The Saguaros / Frontdoors', source: 'https://frontdoorsmedia.com/community/the-saguaros-olympiad-sets-new-fundraising-record/' },
];

export default function GameDay({ onGuide }: { onGuide: () => void }) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const items = [...list.current!.children];
    const watch = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) setActive(items.indexOf(entry.target)); }), { rootMargin: '-54% 0px -45% 0px' });
    items.forEach(item => watch.observe(item));
    return () => watch.disconnect();
  }, []);
  return <section className={styles.story} aria-label="What game day looks like">
    <div className={styles.frame}>
      {steps.map((step, i) => <Image key={step.src} src={step.src} alt={step.alt} fill sizes="(max-width:860px) 100vw, 58vw" data-on={i <= active || undefined} style={{ objectPosition: step.position }}/>)}
      <a href={steps[active].source} target="_blank" rel="noreferrer">{steps[active].credit}</a>
    </div>
    <ol ref={list}>{steps.map((step, i) => <li key={step.title} data-active={i === active || undefined}><h2>{step.title}</h2><p>{step.body}</p>{i === steps.length - 1 && <button className={styles.link} onClick={onGuide}>Read the full team guide</button>}</li>)}</ol>
  </section>;
}
