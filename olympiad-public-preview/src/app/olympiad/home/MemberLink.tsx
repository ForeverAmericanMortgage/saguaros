'use client';
import { useEffect, useState } from 'react';
import { memberLink, memberMessage, memberSlug, rememberName, shareLinks, startingName } from '../member-referral';
import { EVENT } from '../event';
import styles from './home.module.css';

export default function MemberLink() {
  const [name, setName] = useState('');
  const [edited, setEdited] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  // The remembered name is only known in the browser, after the first paint.
  useEffect(() => { const id = requestAnimationFrame(() => setName(current => current || startingName(window.location.search))); return () => cancelAnimationFrame(id); }, []);
  const ready = memberSlug(name).includes('-');
  const message = edited ?? memberMessage(name, EVENT);
  const share = shareLinks(name, message);
  const copy = async (text: string, label: string) => { try { await navigator.clipboard.writeText(text); setStatus(`${label} copied.`); } catch { setStatus('Copying is blocked in this browser. Select the text and copy it.'); } };
  return <main className={styles.home}>
    <section className={styles.member}>
      <div><h1>Bring a team. <em>Get the credit.</em></h1><p className={styles.lead}>Type your name, tap a button, pick your people. The message is already written, and any team that registers from your link has your name on it.</p></div>
      <div className={styles.form}>
        <label>Your first and last name<input value={name} onChange={e => { setName(e.target.value); setEdited(null); setStatus(''); rememberName(e.target.value); }} autoComplete="name" maxLength={80}/></label>
        {!ready && <p className={styles.hint}>Use your name as the club has it, so your teams match up.</p>}
        {ready && <>
          <div className={styles.share}>
            <a className={styles.gold} href={share.text}>Text it</a>
            <a className={styles.gold} href={share.email}>Email it</a>
            <a className={styles.outline} href={share.signup}>Sign up my own team</a>
          </div>
          <p className={styles.hint}>You choose who gets it, and nothing sends until you hit send. Emailing a group? Put everyone in Bcc.</p>
          <label>Your message <span>(make it yours)</span><textarea rows={7} value={message} onChange={e => setEdited(e.target.value)}/></label>
          <div className={styles.shareMore}>
            <button onClick={() => copy(message, 'Message')}>Copy the message</button>
            <button onClick={() => copy(memberLink(name), 'Link')}>Copy just my link</button>
            <a href={share.gmail} target="_blank" rel="noreferrer">Open in Gmail</a>
          </div></>}
        <p role="status" className={styles.hint}>{status}</p>
      </div>
    </section>
  </main>;
}
