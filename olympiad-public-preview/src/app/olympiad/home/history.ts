import results from '../data/results-2026.json';

export type PastResult = { name: string; entries: number; totalCents: number; rank: number };
// "Matthews 1" and "The Agency (2)" are entries from one company.
export const companyOf = (name: string) => name.replace(/\s*(\(\d\)|\s\d)$/, '').trim();
const ranked = [...results.teams].sort((a, b) => b.totalCents - a.totalCents);
const byCompany = new Map<string, PastResult>();
ranked.forEach((team, index) => {
  const name = companyOf(team.name), key = name.toLowerCase(), seen = byCompany.get(key);
  if (seen) { seen.entries++; seen.totalCents += team.totalCents; }
  else byCompany.set(key, { name, entries: 1, totalCents: team.totalCents, rank: index + 1 });
});
export const pastCompanies = [...byCompany.values()];
export const pastResult = (company: string) => byCompany.get(company.trim().toLowerCase());
export const entryCount = results.teams.length;
export const raised2026 = Math.floor(results.reportTotalCents / 100);
