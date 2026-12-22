export const interestIntents = { in: 'We’re in', maybe: 'Thinking about it', call: 'Call me' } as const;
export type InterestIntent = keyof typeof interestIntents;
export type Interest = { name: string; company: string; email: string; phone: string; intent: InterestIntent; member: string };

const line = (value: unknown, max: number) => typeof value === 'string' && value.length <= max && !/[\r\n<>]/.test(value) ? value.trim() : null;

export function validateInterest(body: Record<string, unknown>): { value: Interest } | { error: string } {
  const name = line(body.name, 120), company = line(body.company, 160), email = line(body.email, 254)?.toLowerCase();
  const phone = line(body.phone ?? '', 40), member = line(body.member ?? '', 80);
  if (!name) return { error: 'Add your name.' };
  if (!company) return { error: 'Add your company.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Check your email address.' };
  if (phone === null || (phone && phone.replace(/\D/g, '').length < 7)) return { error: 'Check your phone number.' };
  if (typeof body.intent !== 'string' || !Object.hasOwn(interestIntents, body.intent)) return { error: 'Choose where your team stands.' };
  if (body.intent === 'call' && !phone) return { error: 'Add a phone number so we can call you.' };
  return { value: { name, company, email, phone, intent: body.intent as InterestIntent, member: member && /^[a-z0-9-]+$/.test(member) ? member : '' } };
}
