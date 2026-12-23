// Public pages whose visits we count. The chairman portal, invitations, roster links and sign-in stay out.
const publicPages = ["/", "/companies", "/sponsorships", "/tax-credit", "/team-guide", "/olympiad", "/olympiad/privacy", "/olympiad/terms"];
const publicHosts = ["scottsdaleolympiad.com", "www.scottsdaleolympiad.com"];

/** The address to count, without anything after ? or #, or null when the visit must not be counted. */
export function countedUrl(raw: string): string | null {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (!publicHosts.includes(url.hostname)) return null;
  const path = url.pathname.replace(/\/+$/, "") || "/";
  return publicPages.includes(path) ? url.origin + path : null;
}

/** Whether the part of the address after # opens team registration. */
export const opensRegistration = (hash: string) => ["#captain", "#register", "#team"].includes(hash);
