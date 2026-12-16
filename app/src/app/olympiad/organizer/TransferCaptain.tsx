import { useState } from 'react';
import styles from './organizer.module.css';

type Props = {
  team: string; current: string; name: string; phone: string;
  onSaved: (email: string, name: string, phone: string) => void;
  onAccessDenied: () => void;
};

export default function TransferCaptain(props: Props) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState(props.name);
  const [phone, setPhone] = useState(props.phone);
  const [review, setReview] = useState<{company:string; confirmation:string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  function reset() {
    setEmail(''); setName(props.name); setPhone(props.phone); setReview(null); setNotice('');
  }
  async function submit() {
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/olympiad/api/transfer-captain', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({team:props.team, current:props.current, email, name, phone,
          action:review ? 'confirm' : 'preview', confirmation:review?.confirmation}),
      });
      if (response.status === 401 || response.status === 403) return props.onAccessDenied();
      const result = await response.json();
      if (!response.ok) {
        setReview(null); setNotice(result.error || 'Refresh the team and retry.'); return;
      }
      if (!review && result.confirmation) return setReview(result);
      if (!result.transferred) throw new Error();
      props.onSaved(email.trim().toLowerCase(), name.trim(), phone.trim());
      setReview(null); setEmail('');
      setNotice('Captain transferred. The new captain can sign in under Manage my team. No invitation was sent.');
      window.dispatchEvent(new Event('olympiad-audience-changed'));
    } catch {
      setReview(null); setNotice('Transfer status unknown. Refresh the overview before retrying.');
    } finally { setBusy(false); }
  }
  return <details className={styles.logoManagement}>
    <summary>Transfer captain</summary>
    <form className={styles.transfer} onSubmit={event=>{event.preventDefault();void submit();}}>
      {review ? <>
        <strong>Review transfer for {review.company}</strong>
        <div>Current login<br/>{props.current}</div>
        <div>New captain<br/><strong>{name}</strong><br/>{email}<br/>{phone}</div>
        <p>The current login will lose team access immediately. The new captain can manage the roster and view private contact details. Existing roster links stay valid. Marketing preferences stay with each account.</p>
        <button disabled={busy} type="button" onClick={()=>setReview(null)}>Edit details</button>
      </> : <>
        <p>Ask the new captain to sign in once at scottsdaleolympiad.com/#signin. They should skip team registration.</p>
        <label>New sign-in email<input required type="email" autoComplete="off" value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/></label>
        <label>Captain first and last name<input required maxLength={120} value={name} disabled={busy} onChange={e=>setName(e.target.value)}/></label>
        <label>Captain phone<input required type="tel" maxLength={40} value={phone} disabled={busy} onChange={e=>setPhone(e.target.value)}/></label>
      </>}
      <button key={review?'confirm':'preview'} type="submit" disabled={busy}>{busy?'Please wait…':review?'Confirm transfer':'Review transfer'}</button>
      <button type="button" disabled={busy} onClick={reset}>Cancel</button>
      <div role="status">{notice}</div>
    </form>
  </details>;
}
