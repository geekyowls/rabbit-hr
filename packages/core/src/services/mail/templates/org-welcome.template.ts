import {
  BuiltEmail,
  BRAND_NAME,
  button,
  details,
  escapeHtml,
  note,
  paragraph,
  renderEmail,
  textFooter,
} from './utils';

export interface OrgWelcomeEmailVariables {
  adminName: string;
  organizationName: string;
  email: string;
  password: string;
  loginLink: string;
}

export function buildOrgWelcomeEmail(
  vars: OrgWelcomeEmailVariables,
): BuiltEmail {
  const url = (vars.loginLink || 'https://app.rabbithr.co').replace(/\/+$/, '');
  const line = `${vars.organizationName} is set up on ${BRAND_NAME} and you are its admin.`;
  return {
    subject: `${vars.organizationName} is ready on ${BRAND_NAME}`,
    text: `Hi ${vars.adminName},\n\n${line}\n\nEmail: ${vars.email}\nTemporary password: ${vars.password}\n\nSign in: ${url}\n\nChange the password after you sign in.${textFooter()}`,
    html: renderEmail(
      line,
      paragraph(`Hi ${escapeHtml(vars.adminName)},`) +
        paragraph(escapeHtml(line)) +
        details([
          ['Email', vars.email],
          ['Temporary password', vars.password],
        ]) +
        button('Sign in', url) +
        note('Change the password after you sign in.'),
    ),
  };
}
