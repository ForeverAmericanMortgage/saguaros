// One place for the 2027 facts every page repeats.
export const EVENT = {
  year: 2027,
  date: '2027-04-16',
  dateLong: 'Friday, April 16, 2027',
  dateShort: 'April 16, 2027',
  venue: 'Scottsdale Stadium',
  teamGoal: 150,
  teamMinimumDollars: 3000,
  rosterMinimum: 6,
} as const;

/** Whole days until game day, counted on the Arizona calendar. Never negative. */
export function daysToGameDay(now: Date = new Date()): number {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Phoenix', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return Math.max(0, Math.round((Date.parse(`${EVENT.date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000));
}

/** Time left until April 16 begins in Arizona (UTC-7 all year). */
export function timeToGameDay(now: Date) {
  const left = Math.max(0, Math.floor((Date.parse(`${EVENT.date}T00:00:00-07:00`) - now.getTime()) / 1000));
  return { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
}
