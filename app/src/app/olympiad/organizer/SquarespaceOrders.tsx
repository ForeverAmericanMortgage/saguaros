'use client';
import { useState } from 'react';
import { holdText, type SquarespaceFeed, type SquarespaceOrder } from '../fundraising-model';
import desk from './fundraising.module.css';

type Team = { id: string; name: string };
type Props = { feed: SquarespaceFeed; teams: Team[]; busy: boolean; money: (cents: number) => string; nameOf: (id: string) => string; onReview: (body: Record<string, unknown>, done: string) => Promise<boolean> };

function Order({ order, teams, busy, money, nameOf, onReview }: Omit<Props, 'feed'> & { order: SquarespaceOrder }) {
  const [team, setTeam] = useState(order.team_id ?? '');
  const [remember, setRemember] = useState(true);
  const amount = money(order.paid_cents - order.refunded_cents);
  const label = order.order_number ? `Order ${order.order_number}` : 'Order';
  const canRemember = !!order.team && order.hold_reason !== 'mixed' && team !== order.team_id;
  const review = (decision: string, done: string) => void onReview({ action: 'review-squarespace-order', order_id: order.order_id, decision, ...(decision === 'count' ? { team_id: team, remember: canRemember && remember } : {}) }, done);
  return <li>
    <div>
      <strong>{label} · {amount}</strong>
      <span>{[order.team && `Team on the order: ${order.team}`, order.member && `Referred by ${order.member}`, order.refunded_cents > 0 && `${money(order.refunded_cents)} refunded`].filter(Boolean).join(' · ')}</span>
      {order.status === 'pending' && <em>{holdText(order.hold_reason)}</em>}
      {order.status === 'posted' && <span>Counted for {nameOf(order.team_id ?? '')}</span>}
      {order.hold_reason === 'refunded' && <span>Fully refunded</span>}
    </div>
    {order.status === 'pending' ? <div className={desk.decide}>
      <label>Team<select value={team} onChange={event => setTeam(event.target.value)}><option value="">Choose a team</option>{teams.map(choice => <option key={choice.id} value={choice.id}>{choice.name}</option>)}</select></label>
      {canRemember && team && <label className={desk.remember}><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)}/>Send future “{order.team}” orders to this team</label>}
      <button type="button" disabled={busy || !team} aria-label={`Count ${label}`} onClick={() => review('count', `${label} counted for ${nameOf(team)}.`)}>{order.hold_reason === 'invoice' ? 'It’s paid, count it' : 'Count it'}</button>
      <button type="button" disabled={busy} aria-label={`Leave ${label} off the board`} onClick={() => review('leave_off', `${label} left off the board.`)}>Leave off</button>
    </div> : order.hold_reason !== 'refunded' && <button type="button" disabled={busy} aria-label={`Move ${label} back to review`} onClick={() => review('hold', `${label} moved back to review.`)}>Review again</button>}
  </li>;
}

/** Orders the hub sends from Squarespace. Clear matches count on their own; the rest wait here. */
export default function SquarespaceOrders({ feed, ...props }: Props) {
  const waiting = feed.orders.filter(order => order.status === 'pending');
  const counted = feed.orders.filter(order => order.status === 'posted');
  const off = feed.orders.filter(order => order.status === 'void');
  const list = (orders: SquarespaceOrder[], label: string) => <ul className={`${desk.entries} ${desk.orders}`} aria-label={label}>{orders.map(order => <Order key={`${order.order_id}:${order.status}`} order={order} {...props}/>)}</ul>;
  return <section className={desk.squarespace} aria-labelledby="squarespace-title">
    <h3 id="squarespace-title">Squarespace orders{waiting.length ? `: ${waiting.length} to review` : ''}</h3>
    <p className={desk.fine}>{feed.enabled ? `Paid orders are added on their own every 10 minutes, so there is no need to type them in below. ${feed.last_received_at ? `Last checked ${new Date(feed.last_received_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Phoenix' })}.` : 'Waiting for the first check.'}` : 'Automatic orders are switched off. Nothing new is coming in from Squarespace.'}</p>
    {waiting.length ? list(waiting, 'Orders to review') : <p>Nothing needs your review.</p>}
    {counted.length > 0 && <details><summary>Counted orders{counted.length >= 100 ? ' (latest 100)' : ` (${counted.length})`}</summary>{list(counted, 'Counted orders')}</details>}
    {off.length > 0 && <details><summary>Left off or refunded{off.length >= 100 ? ' (latest 100)' : ` (${off.length})`}</summary>{list(off, 'Orders left off the board')}</details>}
  </section>;
}
