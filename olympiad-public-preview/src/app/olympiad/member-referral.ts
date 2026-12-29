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
// The club list marks prospectives as "First Last (P)"; their link is still just their name.
export function matchMember<T extends { id: string; name: string }>(members: T[], slug: string): string {
  if (!slug) return '';
  const exact = members.filter(member => memberSlug(member.name) === slug);
  const matches = exact.length ? exact : members.filter(member => memberSlug(member.name.replace(/\s*\(P\)\s*$/i, '')) === slug);
  return matches.length === 1 ? matches[0].id : '';
}

// What a member sends from the share page. The name stays on their own device for next time.
const NAME_KEY = 'olympiad-member-name';
export function rememberName(name: string): void { try { localStorage.setItem(NAME_KEY, name); } catch {} }
export function startingName(search: string): string {
  try { const saved = localStorage.getItem(NAME_KEY); if (saved) return saved.slice(0, 80); } catch {}
  const slug = memberSlug(new URLSearchParams(search).get('member') || '');
  return slug.split('-').filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
}
export function memberLink(name: string): string { return `https://scottsdaleolympiad.com/?member=${memberSlug(name)}`; }
export function memberMessage(name: string, event: { dateLong: string; venue: string }): string {
  return `Hey! I’m a member of the Saguaros and we’re putting on Scottsdale Olympiad, a field day where Valley companies compete for Arizona’s kids. It’s ${event.dateLong} at ${event.venue}. I think your team would have a blast. Take a look: ${memberLink(name)}`;
}
const SUBJECT = 'Get your team in for Scottsdale Olympiad';
/** Links that open the member's own texting or email app with the message written. Nothing is sent for them. */
export function shareLinks(name: string, message: string) {
  const text = encodeURIComponent(message);
  const body = encodeURIComponent(`${message}\n\n${name.trim()}`);
  const subject = encodeURIComponent(SUBJECT);
  return {
    text: `sms:?&body=${text}`,
    email: `mailto:?subject=${subject}&body=${body}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`,
    signup: `/?member=${memberSlug(name)}#register`,
  };
}
