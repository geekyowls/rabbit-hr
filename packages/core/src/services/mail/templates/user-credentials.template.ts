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

export interface UserCredentialsEmailVariables {
  userName: string;
  organizationName: string;
  email: string;
  password: string;
  loginUrl?: string;
}

function signInUrl(loginUrl?: string): string {
  return (loginUrl || 'https://app.rabbithr.co').replace(/\/+$/, '');
}

export function buildUserCredentialsEmail(
  vars: UserCredentialsEmailVariables,
): BuiltEmail {
  const url = signInUrl(vars.loginUrl);
  const line = `You have an account on ${vars.organizationName} in ${BRAND_NAME}.`;
  return {
    subject: `Your ${BRAND_NAME} account for ${vars.organizationName}`,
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
