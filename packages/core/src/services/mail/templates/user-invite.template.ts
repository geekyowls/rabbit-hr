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

export interface UserInviteEmailVariables {
  userName: string;
  inviterName: string;
  organizationName: string;
  inviteLink: string;
  email: string;
  expiryHours: number;
}

export function buildUserInviteEmail(
  vars: UserInviteEmailVariables,
): BuiltEmail {
  const expiry =
    vars.expiryHours >= 48
      ? `${Math.round(vars.expiryHours / 24)} days`
      : `${vars.expiryHours} hours`;
  const line = `${vars.inviterName} invited you to join ${vars.organizationName} on ${BRAND_NAME}.`;
  return {
    subject: `${vars.inviterName} invited you to ${vars.organizationName} on ${BRAND_NAME}`,
    text: `Hi ${vars.userName},\n\n${line}\n\nAccept the invite: ${vars.inviteLink}\n\nThe link expires in ${expiry}.${textFooter()}`,
    html: renderEmail(
      line,
      paragraph(`Hi ${escapeHtml(vars.userName)},`) +
        paragraph(escapeHtml(line)) +
        button('Accept invite', vars.inviteLink) +
        note(`The link expires in ${expiry}.`) +
        fallbackLink(vars.inviteLink),
    ),
  };
}
