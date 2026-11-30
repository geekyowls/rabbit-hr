import {
  BuiltEmail,
  BRAND_NAME,
  button,
  escapeHtml,
  fallbackLink,
  note,
  paragraph,
  renderEmail,
  textFooter,
} from './utils';

export interface PasswordResetEmailVariables {
  userName: string;
  organizationName: string;
  resetLink: string;
  expiryHours: number;
}

export function buildPasswordResetEmail(
  vars: PasswordResetEmailVariables,
): BuiltEmail {
  const expiry =
    vars.expiryHours === 1 ? '1 hour' : `${vars.expiryHours} hours`;
  return {
    subject: `Reset your ${BRAND_NAME} password`,
    text: `Hi ${vars.userName},\n\nSomeone asked to reset the password for your ${BRAND_NAME} account. Choose a new one here: ${vars.resetLink}\n\nThe link expires in ${expiry}. If you did not ask for this, you can ignore this email and your password stays the same.${textFooter()}`,
    html: renderEmail(
      `Choose a new password for ${BRAND_NAME}`,
      paragraph(`Hi ${escapeHtml(vars.userName)},`) +
        paragraph(
          `Someone asked to reset the password for your ${BRAND_NAME} account.`,
        ) +
        button('Choose a new password', vars.resetLink) +
        note(
          `The link expires in ${expiry}. If you did not ask for this, you can ignore this email and your password stays the same.`,
        ) +
        fallbackLink(vars.resetLink),
    ),
  };
}
