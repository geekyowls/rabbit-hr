import { buildUrl } from '../../../utils/url-builder';

export const BRAND_NAME = 'RabbitHR';
export const SUPPORT_EMAIL = 'hello@rabbithr.co';

const BRAND = '#3F6650';
const INK = '#16201a';
const MUTED = '#5b6660';
const FAINT = '#8a9490';
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export { buildUrl };

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(str: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return str.replace(/[&<>"']/g, (char) => htmlEscapes[char]);
}

export function paragraph(html: string): string {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.6;color:${INK};">${html}</p>`;
}

export function note(html: string): string {
  return `<p style="margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:1.6;color:${MUTED};">${html}</p>`;
}

export function code(value: string): string {
  return `<p style="margin:8px 0 20px;font-family:${FONT};font-size:32px;font-weight:700;letter-spacing:6px;color:${INK};">${escapeHtml(value)}</p>`;
}

export function button(label: string, url: string): string {
  return `<table cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;"><tr><td style="background:${BRAND};border-radius:6px;"><a href="${escapeHtml(url)}" style="display:inline-block;padding:11px 20px;font-family:${FONT};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`;
}

export function fallbackLink(url: string): string {
  return note(
    `If the button does not work, paste this link into your browser:<br><a href="${escapeHtml(url)}" style="color:${MUTED};word-break:break-all;">${escapeHtml(url)}</a>`,
  );
}

export function details(rows: Array<[string, string]>): string {
  const cells = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 16px 4px 0;font-family:${FONT};font-size:14px;color:${MUTED};white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:4px 0;font-family:${FONT};font-size:14px;color:${INK};word-break:break-all;">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  return `<table cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">${cells}</table>`;
}

export function renderEmail(preheader: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
</head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;">
<tr><td style="padding:32px 20px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
<tr><td style="padding:0 0 28px;font-family:${FONT};font-size:16px;font-weight:700;color:${BRAND};">${BRAND_NAME}</td></tr>
<tr><td>${body}</td></tr>
<tr><td style="padding:24px 0 0;border-top:1px solid #e4e7e3;font-family:${FONT};font-size:12px;line-height:1.6;color:${FAINT};">${BRAND_NAME} &middot; <a href="https://rabbithr.co" style="color:${FAINT};">rabbithr.co</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function textFooter(): string {
  return `\n\n${BRAND_NAME} · rabbithr.co`;
}
