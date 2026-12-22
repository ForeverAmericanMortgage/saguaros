'use client';
import { useEffect, useState } from 'react';
import { interestIntents, type InterestIntent } from '../interest-model';
import styles from './interest.module.css';

type Lead = { id: string; name: string; company: string; email: string; phone: string; intent: InterestIntent; referring_member: string; created_at: string };

export default function InterestLeads({ active }: { active: boolean }) {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    let mounted = true;
    fetch('/olympiad/api/interest', { cache: 'no-store' })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error); if (mounted) { setLeads(data.leads); setError(''); } })
      .catch(e => { if (mounted) setError(e.message || 'Interested companies could not be loaded.'); });
    return () => { mounted = false; };
  }, [active, attempt]);
  return <section className={styles.panel} aria-labelledby="interest-title">
    <h2 id="interest-title">Interested companies{leads ? ` (${leads.length})` : ''}</h2>
    <p>People who used the “I’m interested” form on the website. They have not registered yet.</p>
    {error ? <p role="alert">{error} <button onClick={() => setAttempt(n => n + 1)}>Try again</button></p>
      : !leads ? <p role="status">Loading…</p>
      : !leads.length ? <p>No one yet. New names appear here as soon as they submit the form.</p>
      : <ul>{leads.map(lead => <li key={lead.id}>
          <div><strong>{lead.company}</strong><span>{lead.name}{lead.referring_member ? ` · via ${lead.referring_member.replaceAll('-', ' ')}` : ''}</span></div>
          <b data-intent={lead.intent}>{interestIntents[lead.intent]}</b>
          <div><a href={`mailto:${lead.email}`}>{lead.email}</a>{lead.phone && <a href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`}>{lead.phone}</a>}</div>
          <time dateTime={lead.created_at}>{new Date(lead.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Phoenix' })}</time>
        </li>)}</ul>}
  </section>;
}
