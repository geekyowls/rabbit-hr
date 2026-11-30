import {
  BuiltEmail,
  BRAND_NAME,
  details,
  paragraph,
  renderEmail,
} from './utils';

export interface SignupWaitlistVariables {
  email: string;
  firstName: string;
  lastName?: string | null;
  phone: string | null;
  phoneCountryCode: string | null;
  organizationName: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  submittedAt: Date;
}

export function buildSignupWaitlistEmail(
  vars: SignupWaitlistVariables,
): BuiltEmail {
  const name = [vars.firstName, vars.lastName].filter(Boolean).join(' ');
  const phone = vars.phone
    ? [vars.phoneCountryCode, vars.phone].filter(Boolean).join(' ')
    : 'Not given';
  const rows: Array<[string, string]> = [
    ['Name', name],
    ['Email', vars.email],
    ['Phone', phone],
    ['Agency', vars.organizationName],
    ['Submitted', vars.submittedAt.toISOString()],
    ['IP', vars.ipAddress || 'Unknown'],
    ['Browser', vars.userAgent || 'Unknown'],
  ];
  return {
    subject: `[${BRAND_NAME}] Waitlist signup: ${name} (${vars.organizationName})`,
    text: `A signup came in while waitlist mode is on.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReach out to onboard them.`,
    html: renderEmail(
      `Waitlist signup from ${name}`,
      paragraph('A signup came in while waitlist mode is on.') +
        details(rows) +
        paragraph('Reach out to onboard them.'),
    ),
  };
}
