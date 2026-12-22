'use client';
import { useEffect, useState } from 'react';
import { daysToGameDay, timeToGameDay } from '../event';
import styles from './home.module.css';

export default function Countdown() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0), timer = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  const left = now ? timeToGameDay(now) : null;
  const parts: [string, number | undefined][] = [['days', left?.days], ['hours', left?.hours], ['min', left?.minutes], ['sec', left?.seconds]];
  return <div className={styles.countdown} role="img" aria-label={now ? `${daysToGameDay(now)} days until game day` : 'Countdown to game day'}>
    {parts.map(([label, value]) => {
      const text = value === undefined ? '--' : String(value).padStart(2, '0');
      return <div key={label}><b>{[...text].map((digit, i) => <i key={`${i}-${digit}`}>{digit}</i>)}</b><span>{label}</span></div>;
    })}
  </div>;
}
