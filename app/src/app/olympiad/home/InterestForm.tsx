'use client';
import { useState, type FormEvent } from 'react';
import { interestIntents, validateInterest, type Interest } from '../interest-model';
import { savedMember } from '../member-referral';
import styles from './home.module.css';

const emailLink = (lead: Interest) => `mailto:scaldwell@saguaros.com?subject=${encodeURIComponent(`Olympiad 2027: ${lead.company}`)}&body=${encodeURIComponent(`${interestIntents[lead.intent]}\n\n${lead.name}\n${lead.company}\n${lead.email}\n${lead.phone}`)}`;

export default function InterestForm() {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const [fallback, setFallback] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), member: savedMember() };
    setError(''); setFallback('');
    const checked = validateInterest(body);
    if ('error' in checked) { setError(checked.error); return; }
    setState('busy');
    try {
      const response = await fetch('/olympiad/api/interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error); }
      setState('done');
    } catch (e) {
      setState('idle');
      setError(e instanceof Error && e.message ? e.message : 'We could not save that just now.');
      setFallback(emailLink(checked.value));
    }
  }
  if (state === 'done') return <div className={styles.form} role="status"><h3>Got it. Thank you.</h3><p>We’ll be in touch. If you’re ready now, you can <a href="#captain">register your team</a>.</p></div>;
  return <form className={styles.form} onSubmit={submit} noValidate>
    <label>Your name<input name="name" autoComplete="name" maxLength={120} required/></label>
    <label>Company<input name="company" autoComplete="organization" maxLength={160} required/></label>
    <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
    <label>Phone <span>(optional unless you’d like a call)</span><input name="phone" type="tel" autoComplete="tel" maxLength={40}/></label>
    <fieldset><legend>Where does your team stand?</legend>{Object.entries(interestIntents).map(([value, label]) => <label key={value}><input type="radio" name="intent" value={value} defaultChecked={value === 'maybe'}/><span>{label}</span></label>)}</fieldset>
    <label className={styles.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
    {error && <p className={styles.error} role="alert">{error}{fallback && <> <a href={fallback}>Email us instead</a>, your details are filled in.</>}</p>}
    <button className={styles.gold} disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'I’m interested'}</button>
  </form>;
}
