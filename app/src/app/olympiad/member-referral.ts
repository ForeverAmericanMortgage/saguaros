// A Saguaros member's personal link is /?member=first-last. The name travels with the
// visitor so the registration form can preselect the member; the captain can change it.
const KEY = 'olympiad-member';
const DAYS = 60;

export function memberSlug(name: string): string {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
export function captureMember(search: string): void {
  const slug = memberSlug(new URLSearchParams(search).get('member') || '');
  if (!slug) return;
  try { localStorage.setItem(KEY, JSON.stringify({ slug, expires: Date.now() + DAYS * 86400000 })); } catch {}
}
export function savedMember(): string {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return saved && typeof saved.slug === 'string' && saved.expires > Date.now() ? memberSlug(saved.slug) : '';
  } catch { return ''; }
}
export function matchMember<T extends { id: string; name: string }>(members: T[], slug: string): string {
  const matches = slug ? members.filter(member => memberSlug(member.name) === slug) : [];
  return matches.length === 1 ? matches[0].id : '';
}
