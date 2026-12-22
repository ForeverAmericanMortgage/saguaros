'use client';
import { useState } from 'react';
import { memberSlug } from '../member-referral';
import { EVENT } from '../event';
import styles from './home.module.css';

export default function MemberLink() {
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const slug = memberSlug(name);
  const ready = slug.includes('-');
  const link = `https://scottsdaleolympiad.com/?member=${slug}`;
  const message = `Hey! I’m a member of the Saguaros and we’re putting on Scottsdale Olympiad, a field day where Valley companies compete for Arizona’s kids. It’s ${EVENT.dateLong} at ${EVENT.venue}. I think your team would have a blast. Take a look: ${link}`;
  const copy = async (text: string, label: string) => { try { await navigator.clipboard.writeText(text); setStatus(`${label} copied.`); } catch { setStatus('Copying is blocked in this browser. Select the text and copy it.'); } };
  return <main className={styles.home}>
    <section className={styles.member}>
      <div><h1>Bring a team. <em>Get the credit.</em></h1><p className={styles.lead}>Send companies your own link. When they register, your name is already picked as the member who referred them.</p></div>
      <div className={styles.form}>
        <label>Your first and last name<input value={name} onChange={e => { setName(e.target.value); setStatus(''); }} autoComplete="name" maxLength={80}/></label>
        <p className={styles.hint}>Use your name as it appears on the club’s referral list, so it matches.</p>
        {ready && <><label>Your link<input readOnly value={link} onFocus={e => e.target.select()}/></label>
          <label>A text you can send<textarea readOnly rows={6} value={message} onFocus={e => e.target.select()}/></label>
          <div className={styles.actions}><button className={styles.gold} onClick={() => copy(message, 'Text')}>Copy the text</button><button className={styles.outline} onClick={() => copy(link, 'Link')}>Copy just the link</button></div></>}
        <p role="status" className={styles.hint}>{status}</p>
      </div>
    </section>
  </main>;
}
