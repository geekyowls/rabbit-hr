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

export interface AdminPasswordResetEmailVariables {
  userName: string;
  organizationName: string;
  email: string;
  password: string;
  loginUrl?: string;
}

function signInUrl(loginUrl?: string): string {
  return (loginUrl || 'https://app.rabbithr.co').replace(/\/+$/, '');
}

export function buildAdminPasswordResetEmail(
  vars: AdminPasswordResetEmailVariables,
): BuiltEmail {
  const url = signInUrl(vars.loginUrl);
  const line = `An admin at ${vars.organizationName} reset your ${BRAND_NAME} password.`;
  return {
    subject: `Your ${BRAND_NAME} password was reset`,
    text: `Hi ${vars.userName},\n\n${line}\n\nEmail: ${vars.email}\nTemporary password: ${vars.password}\n\nSign in: ${url}\n\nChange the password after you sign in.${textFooter()}`,
    html: renderEmail(
      line,
      paragraph(`Hi ${escapeHtml(vars.userName)},`) +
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
