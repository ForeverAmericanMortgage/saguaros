import { PilotInputError, text, uuid } from './pilot/validation';

/** Whole dollars, for public boards. */
export const wholeDollars = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(cents / 100);

/** Last season's names carry report suffixes such as "(1)" or a franchise line. */
export const shortTeamName = (name: string) => name.replace(/\s+-\s+.*$/, '').replace(/\s*\(\d+\)$/, '');

/** "1,250.50" to 125050. Rejects anything that is not a plain positive dollar amount. */
export function dollarsToCents(value: unknown): number {
  const raw = text(value, 'Amount', 14, true).replace(/^\$\s*/, '');
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(raw)) throw new PilotInputError('Enter the amount in dollars, like 500 or 1,250.50.');
  const [whole, part = ''] = raw.replaceAll(',', '').split('.');
  const cents = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents < 100 || cents > 100000000) throw new PilotInputError('Enter an amount between $1 and $1,000,000.');
  return cents;
}

/** The team is part of the saved reference, so the same check number can never be counted twice for one team. */
export function ledgerEntry(eventId: string, team: { id: string; team_name: string }, amount: unknown, reference: unknown) {
  const note = text(reference, 'Note', 120, true).replace(/\s+/g, ' ');
  return {
    event_id: eventId, team_id: uuid(team.id), source_namespace: 'chairman',
    source_transaction_id: `${team.id}:${note.toLowerCase()}`, olympiad_team_raw: note,
    attribution_status: 'matched', status: 'posted', amount_cents: dollarsToCents(amount),
  };
}

export type SquarespaceOrder = { order_id: string; order_number: string; team_id: string | null; team: string; member: string; paid_cents: number; refunded_cents: number; status: 'posted' | 'pending' | 'void'; hold_reason: string; created_at: string };
export type SquarespaceFeed = { enabled: boolean; last_received_at: string | null; orders: SquarespaceOrder[] };

const holds: Record<string, string> = {
  no_team: 'No team was chosen on this order.',
  no_match: 'No registered team has this name.',
  ambiguous: 'More than one team fits this name.',
  mixed: 'This order covers more than one team or includes other items. Count it for one team, or leave it off and add each team’s share below.',
  invoice: 'Invoiced. Count it once the payment arrives.',
  unpaid: 'Not fully paid yet. It counts on its own once Squarespace shows it paid.',
  possible_duplicate: 'You may have already added this order by hand. Count it only if it is new money.',
  chairman: 'You moved this back to review.',
};
/** Why an order is waiting, in plain words. */
export const holdText = (reason: string) => holds[reason] ?? 'This order needs a look before it counts.';
