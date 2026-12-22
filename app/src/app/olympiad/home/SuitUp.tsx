'use client';
import { useEffect, useRef, useState } from 'react';
import { EVENT } from '../event';
import { entryCount, pastCompanies, pastResult } from './history';
import styles from './home.module.css';

const kits = [
  { name: 'Navy', shirt: '#1e2b46', dark: '#111b30', ink: '#f4c24d', sky: '#f4c24d' },
  { name: 'Green', shirt: '#2c6a3f', dark: '#1a472a', ink: '#ffffff', sky: '#ffe08f' },
  { name: 'Red', shirt: '#c8321f', dark: '#8e1f12', ink: '#ffffff', sky: '#bfd8ee' },
  { name: 'Blue', shirt: '#2a62c4', dark: '#1a4390', ink: '#ffffff', sky: '#f4c24d' },
  { name: 'White', shirt: '#ffffff', dark: '#d3dae4', ink: '#1e2b46', sky: '#2c6a3f' },
  { name: 'Black', shirt: '#23252b', dark: '#101115', ink: '#ffffff', sky: '#ef8a3c' },
] as const;
const W = 1080, H = 1350;

/** The poster people download: their company on the back of a 2027 team shirt. */
function drawPoster(c: CanvasRenderingContext2D, company: string, kit: typeof kits[number], font: string) {
  const onDark = kit.sky === '#2c6a3f', text = onDark ? '#ffffff' : '#132038';
  c.fillStyle = kit.sky; c.fillRect(0, 0, W, H);
  c.fillStyle = onDark ? '#235633' : '#ffffff38'; c.beginPath(); c.arc(W / 2, 640, 500, 0, 7); c.fill();
  c.textAlign = 'center'; c.fillStyle = text; c.font = `700 104px ${font}`; c.letterSpacing = '-5px'; c.fillText('We’re in.', W / 2, 150); c.letterSpacing = '0px';
  const body = new Path2D('M400 250 C440 300 640 300 680 250 L790 292 C850 316 880 350 905 410 L985 610 L830 680 L790 590 C782 760 790 900 800 1060 C640 1092 440 1092 280 1060 C290 900 298 760 290 590 L250 680 L95 610 L175 410 C200 350 230 316 290 292 Z');
  c.save(); c.translate(0, 22); c.fillStyle = '#13203830'; c.fill(body); c.restore();
  c.fillStyle = kit.shirt; c.fill(body);
  c.save(); c.clip(body); c.fillStyle = kit.dark; c.globalAlpha = .55;
  c.fill(new Path2D('M790 292 C770 480 792 620 760 1100 L1000 1100 L1000 292 Z')); c.fill(new Path2D('M290 400 C312 470 300 560 290 690 L240 690 Z'));
  c.globalAlpha = 1; c.strokeStyle = kit.dark; c.lineWidth = 26; c.stroke(new Path2D('M400 250 C440 300 640 300 680 250')); c.lineWidth = 5; c.stroke(new Path2D('M170 660 M95 584 L250 654 M985 584 L830 654'));
  c.restore();
  c.fillStyle = kit.ink;
  const name = (company.trim() || 'Your company').toUpperCase();
  let size = 74; do { c.font = `700 ${size}px ${font}`; size -= 2; } while (c.measureText(name).width > 440 && size > 34);
  const words = name.split(/\s+/), lines = [''];
  for (const word of words) { const next = `${lines.at(-1)} ${word}`.trim(); if (c.measureText(next).width <= 440 || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word); }
  const shown = lines.slice(0, 2), step = size + 10, top = 470 - (shown.length - 1) * step / 2;
  shown.forEach((line, i) => c.fillText(line, W / 2, top + i * step, 450));
  c.font = `700 400px ${font}`; c.letterSpacing = '-26px'; c.fillText('27', W / 2 - 13, 880); c.letterSpacing = '0px';
  c.font = `600 38px ${font}`; c.fillText('SCOTTSDALE OLYMPIAD', W / 2, 985);
  c.fillStyle = text; c.font = `700 50px ${font}`; c.fillText(`${EVENT.dateShort} · ${EVENT.venue}`, W / 2, 1205);
  c.font = `500 34px ${font}`; c.fillText('Playing for Arizona’s kids · scottsdaleolympiad.com', W / 2, 1265);
}

export default function SuitUp({ onRegister }: { onRegister: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [company, setCompany] = useState('');
  const [kit, setKit] = useState(0);
  const [status, setStatus] = useState('');
  const past = pastResult(company);
  useEffect(() => {
    let current = true;
    document.fonts.ready.then(() => { const node = canvas.current; if (current && node) drawPoster(node.getContext('2d')!, company, kits[kit], getComputedStyle(node).fontFamily); });
    return () => { current = false; };
  }, [company, kit]);
  const save = () => canvas.current!.toBlob(async blob => {
    if (!blob) { setStatus('This browser could not make the image.'); return; }
    const file = new File([blob], 'olympiad-2027-were-in.png', { type: 'image/png' });
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return; } }
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = file.name; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    setStatus('Saved. Post it wherever your team will see it.');
  }, 'image/png');
  return <section className={styles.suit} id="suit-up" aria-labelledby="suit-title" tabIndex={-1} style={{ '--kit': kits[kit].sky } as React.CSSProperties}>
    <div><h2 id="suit-title">Put your company on the shirt.</h2>
      <label>Company name<input value={company} list="past-companies" maxLength={48} placeholder="Type your company" autoComplete="organization" onChange={e => { setCompany(e.target.value); setStatus(''); }}/></label>
      <datalist id="past-companies">{pastCompanies.map(item => <option key={item.name} value={item.name}/>)}</datalist>
      <fieldset><legend>Team color</legend>{kits.map((item, i) => <label key={item.name} title={item.name}><input type="radio" name="kit" checked={i === kit} onChange={() => setKit(i)}/><span style={{ background: item.shirt }}><b>{item.name}</b></span></label>)}</fieldset>
      <div className={styles.past} aria-live="polite">{past && <p key={past.name}><strong>${Math.floor(past.totalCents / 100).toLocaleString('en-US')}</strong><span>{past.name} raised that in 2026{past.entries > 1 ? ` across ${past.entries} team entries` : `, #${past.rank} of ${entryCount} team entries`}. Ready to top it?</span></p>}</div>
      <div className={styles.actions}><button className={styles.navy} onClick={save}>Save the image</button><button className={styles.ghost} onClick={onRegister}>Make it official</button></div>
      <p role="status" className={styles.hint}>{status}</p>
    </div>
    <canvas ref={canvas} width={W} height={H} role="img" aria-label={`${kits[kit].name} team shirt with ${company.trim() || 'your company'} and the number 27 on the back`}/>
  </section>;
}
