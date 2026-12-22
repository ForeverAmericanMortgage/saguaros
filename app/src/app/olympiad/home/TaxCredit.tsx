'use client';
import { useState } from 'react';
import { EVENT } from '../event';
import styles from './home.module.css';

// Arizona Department of Revenue limits for gifts to Qualifying Charitable Organizations.
const limits = { 2026: { single: 506, joint: 1009 }, 2027: { single: 513, joint: 1022 } } as const;
const dollars = (value: number) => `$${value.toLocaleString('en-US')}`;

export default function TaxCredit() {
  const [year, setYear] = useState<2026 | 2027>(2026);
  const [single, setSingle] = useState(4);
  const [joint, setJoint] = useState(2);
  const total = single * limits[year].single + joint * limits[year].joint;
  const stepper = (label: string, value: number, set: (n: number) => void) => <div className={styles.stepper}><span>{label}</span><button aria-label={`One fewer: ${label}`} disabled={value === 0} onClick={() => set(value - 1)}>−</button><output>{value}</output><button aria-label={`One more: ${label}`} disabled={value === 50} onClick={() => set(value + 1)}>+</button></div>;
  return <main className={styles.home}>
    <section className={styles.taxHero}>
      <div><h1>Your Arizona taxes can go to <em>Arizona’s kids.</em></h1>
        <p className={styles.lead}>Give to the Saguaros’ charity and take the same amount off the Arizona income tax you owe, dollar for dollar, up to the yearly limit.</p>
        <div className={styles.actions}><a className={styles.gold} href="https://www.saguaros.tax/" target="_blank" rel="noreferrer">Give at saguaros.tax</a></div></div>
      <div className={styles.calc}>
        <h2>What your team could raise</h2>
        <fieldset><legend>Count it on which tax year?</legend>{([2026, 2027] as const).map(y => <label key={y}><input type="radio" name="tax-year" checked={year === y} onChange={() => setYear(y)}/><span>{y}</span></label>)}</fieldset>
        {stepper(`Single filers, up to ${dollars(limits[year].single)}`, single, setSingle)}
        {stepper(`Married couples filing jointly, up to ${dollars(limits[year].joint)}`, joint, setJoint)}
        <p className={styles.calcTotal} aria-live="polite"><strong>{dollars(total)}</strong><span>{total >= EVENT.teamMinimumDollars ? 'Past the $3,000 team minimum' : `${dollars(EVENT.teamMinimumDollars - total)} short of the $3,000 team minimum`}</span></p>
      </div>
    </section>
    <section className={styles.ask} aria-labelledby="steps-title">
      <h2 id="steps-title">How it works</h2>
      <ul>
        <li><h3>Give by April 15, 2027</h3><p>Gifts made by then can count on your 2026 Arizona return. That’s the day before Olympiad.</p></li>
        <li><h3>Keep your receipt</h3><p>You’ll file with code <b>20726</b> and the fund name printed on your receipt. Arizona needs both.</p></li>
        <li><h3>Claim it on Form 321</h3><p>The credit comes off the Arizona income tax you owe. Anything unused can carry forward for up to five years.</p></li>
      </ul>
    </section>
    <section className={styles.fine} aria-labelledby="know-title">
      <h2 id="know-title">Good to know</h2>
      <ul>
        <li><b>It’s for people, not companies.</b> Each teammate gives and claims their own credit. Company sponsorships are separate.</li>
        <li><b>It can’t exceed what you owe.</b> The credit lowers your Arizona income tax. It isn’t a cash refund on its own.</li>
        <li><b>The limit covers all your gifts</b> to this type of charity in a tax year, not each one.</li>
        <li><b>Team credit.</b> How to tie a gift to your team’s 2027 total will be posted when fundraising opens.</li>
      </ul>
      <p>This is general information, not tax advice. Check with your tax professional and the <a href="https://azdor.gov/tax-credits/credits-contributions-qcos-and-qfcos" target="_blank" rel="noreferrer">Arizona Department of Revenue</a>.</p>
    </section>
  </main>;
}
