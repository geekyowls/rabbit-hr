const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'hotmail.co.uk',
  'live.com',
  'live.co.uk',
  'msn.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.co.in',
  'ymail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'gmx.com',
  'zoho.com',
  'rediffmail.com',
]);

const TIMEZONE_COUNTRIES: Array<[RegExp, string]> = [
  [/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/, 'GB'],
  [/^Europe\/Dublin$/, 'IE'],
  [/^Asia\/(Kolkata|Calcutta)$/, 'IN'],
  [/^Asia\/Singapore$/, 'SG'],
  [/^Asia\/Dubai$/, 'AE'],
  [/^Australia\//, 'AU'],
  [/^Pacific\/Auckland$/, 'NZ'],
  [
    /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina)$/,
    'CA',
  ],
  [
    /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.+|Kentucky\/.+)$/,
    'US',
  ],
  [/^Pacific\/Honolulu$/, 'US'],
];

function titleCase(words: string[]): string {
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function splitEmail(email: string): { local: string; domain: string } {
  const [local = '', domain = ''] = email.trim().toLowerCase().split('@');
  return { local: local.split('+')[0], domain };
}

export function guessNameFromEmail(email: string): string {
  const words = splitEmail(email)
    .local.split(/[._-]+/)
    .map((part) => part.replace(/[^a-z]/g, ''))
    .filter((part) => part.length > 1);
  return words.length > 0 && words.length <= 3 ? titleCase(words) : '';
}

export function workDomain(email: string): string | null {
  const { domain } = splitEmail(email);
  if (!domain.includes('.') || PERSONAL_EMAIL_DOMAINS.has(domain)) return null;
  return domain;
}

export function guessAgencyFromEmail(email: string): string {
  const domain = workDomain(email);
  if (!domain) return '';
  const label = domain.replace(/^(www|mail)\./, '').split('.')[0];
  return titleCase(label.split(/[-_]+/).filter(Boolean));
}

export function splitFullName(fullName: string): {
  firstName: string;
  lastName?: string;
} {
  const [firstName = '', ...rest] = fullName.trim().split(/\s+/);
  const lastName = rest.join(' ');
  return lastName ? { firstName, lastName } : { firstName };
}

export function detectRegion(): { country?: string; timezone?: string } {
  let timezone: string | undefined;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timezone = undefined;
  }
  const fromTimezone = timezone
    ? TIMEZONE_COUNTRIES.find(([pattern]) => pattern.test(timezone!))?.[1]
    : undefined;
  const fromLanguage =
    typeof navigator !== 'undefined'
      ? navigator.languages
          ?.map((tag) => tag.split('-')[1])
          .find((region) => !!region && /^[A-Z]{2}$/.test(region))
      : undefined;
  return { country: fromTimezone ?? fromLanguage, timezone };
}
