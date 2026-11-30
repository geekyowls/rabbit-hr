import {
  BuiltEmail,
  BRAND_NAME,
  code,
  note,
  paragraph,
  renderEmail,
  textFooter,
} from './utils';

export interface SignupOtpEmailVariables {
  otp: string;
  expiresInMinutes: number;
}

export function buildSignupOtpEmail(vars: SignupOtpEmailVariables): BuiltEmail {
  const expiry = `It expires in ${vars.expiresInMinutes} minutes.`;
  return {
    subject: `${vars.otp} is your ${BRAND_NAME} code`,
    text: `${vars.otp}\n\nEnter this code to finish signing up. ${expiry}\n\nIf you did not try to sign up, you can ignore this email.${textFooter()}`,
    html: renderEmail(
      `Your ${BRAND_NAME} code is ${vars.otp}`,
      code(vars.otp) +
        paragraph(`Enter this code to finish signing up. ${expiry}`) +
        note('If you did not try to sign up, you can ignore this email.'),
    ),
  };
}
