import {
  BuiltEmail,
  BRAND_NAME,
  SUPPORT_EMAIL,
  button,
  escapeHtml,
  note,
  paragraph,
  renderEmail,
  textFooter,
} from './utils';

export interface WelcomeEmailVariables {
  userName: string;
  organizationName: string;
  loginUrl?: string;
}

export function buildWelcomeEmail(vars: WelcomeEmailVariables): BuiltEmail {
  const url = `${(vars.loginUrl || 'https://app.rabbithr.co').replace(/\/+$/, '')}/dashboard`;
  const name = escapeHtml(vars.userName);
  const org = escapeHtml(vars.organizationName);
  return {
    subject: `${vars.organizationName} is ready on ${BRAND_NAME}`,
    text: `Hi ${vars.userName},\n\n${vars.organizationName} is set up on ${BRAND_NAME}. Open your dashboard: ${url}\n\nThe checklist there walks you through your first job and candidates, or you can load sample data to look around first.\n\nQuestions? Reply to this email or write to ${SUPPORT_EMAIL}.${textFooter()}`,
    html: renderEmail(
      `${vars.organizationName} is ready on ${BRAND_NAME}`,
      paragraph(`Hi ${name},`) +
        paragraph(`${org} is set up on ${BRAND_NAME}.`) +
        button('Open your dashboard', url) +
        paragraph(
          'The checklist there walks you through your first job and candidates, or you can load sample data to look around first.',
        ) +
        note(`Questions? Reply to this email or write to ${SUPPORT_EMAIL}.`),
    ),
  };
}
