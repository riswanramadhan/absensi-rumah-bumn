export const PRIMARY_AUTH_EMAIL_DOMAIN =
  process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN || 'absensi.dev';

export const LEGACY_AUTH_EMAIL_DOMAIN =
  process.env.NEXT_PUBLIC_LEGACY_AUTH_EMAIL_DOMAIN || 'absensi.local';

export function buildAuthEmail(username: string, domain = PRIMARY_AUTH_EMAIL_DOMAIN) {
  const clean = username.trim().toLowerCase();
  return `${clean}@${domain}`;
}

export function getAuthEmailCandidates(username: string) {
  const clean = username.trim().toLowerCase();
  const domains = [PRIMARY_AUTH_EMAIL_DOMAIN, LEGACY_AUTH_EMAIL_DOMAIN].filter(Boolean);
  const uniqueDomains = Array.from(new Set(domains));
  return uniqueDomains.map((domain) => `${clean}@${domain}`);
}
