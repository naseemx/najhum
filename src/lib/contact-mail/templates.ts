import { logoBase64 } from './logo';
import { z } from 'zod';

export const sender = 'no-reply@najhumgroup.com';
const website = 'https://www.najhumgroup.com';
export const mailbox = z.string().trim().max(254).email();
const line = z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/);
const template = z.object({ subject: line, heading: line, body: z.string().trim().min(1).max(3000) });
export const settingsSchema = z.object({ recipient: mailbox, team: template, customer: template });
export type Settings = z.infer<typeof settingsSchema>;
export type Enquiry = {
  name: string; companyName: string | null; email: string; phone: string;
  country: string; industry: string; productName: string; goals: string;
};
export const defaults: Settings = {
  recipient: 'info@najhumgroup.com',
  team: {
    subject: 'New website enquiry | Najhum',
    heading: 'New contact enquiry',
    body: 'A visitor has asked for help with a project. Reply to this email to contact them directly.',
  },
  customer: {
    subject: 'We received your enquiry | Najhum',
    heading: 'Thank you for contacting us.',
    body: 'Our team has received your enquiry. A Najhum specialist will review your requirements and get back to you within 24 hours.\n\nIf you’d like to add anything, just reply to this email.',
  },
};

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;').replace(/\r?\n/g, '<br>');
}

export function renderEmail(settings: Settings, audience: 'team' | 'customer', lead: Enquiry,
  reference = 'NJ-EXAMPLE', logoCid?: string) {
  const internal = audience === 'team';
  const { subject, heading, body } = settings[audience];
  const rows = internal ? [
    ['Full name', lead.name], ['Company', lead.companyName || 'Not provided'],
    ['Business email', lead.email], ['Phone', lead.phone], ['Country', lead.country],
    ['Industry', lead.industry], ['Interested solution', lead.productName], ['Project details', lead.goals],
  ] : [];
  const link = website + '/admin/customers';
  const logo = logoCid ? 'cid:' + logoCid : 'data:image/png;base64,' + logoBase64;
  const action = 'View customers & leads';
  const text = [heading, body, ...rows.map(([label, value]) => label + ': ' + value),
    'Enquiry reference: ' + reference, ...(internal ? [action + ' • ' + link] : []), 'Najhum Technologies • ' + website].join('\n\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#eff4fa;font-family:Arial,sans-serif;color:#0d1d39">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:white;border-radius:16px;overflow:hidden;table-layout:fixed;overflow-wrap:anywhere">
<tr><td style="padding:23px 28px">
<img src="${escape(logo)}" width="118" height="42" alt="Najhum" style="display:block;background:#fff;font:bold 24px/42px Arial,sans-serif;color:#0c1c38;border:0"></td></tr>
<tr><td style="background:#0c1c38;border-bottom:4px solid #2182f5;padding:28px">
<div style="color:#87caff;letter-spacing:2px;font:bold 11px Arial,sans-serif">${internal ? 'WEBSITE ENQUIRY' : 'ENQUIRY RECEIVED'}</div>
<h1 style="margin:12px 0 0;font:bold 27px/1.2 Arial,sans-serif;color:white">${escape(heading)}</h1></td></tr>
<tr><td style="padding:26px 28px 30px;font:16px/1.55 Arial,sans-serif;color:#40536e">
${escape(body)}
${internal ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;table-layout:fixed">
${rows.map(([label,value]) => `<tr><td width="36%" valign="top" style="padding:10px 8px 10px 0;border-top:1px solid #dee7f1;font:bold 13px/1.5 Arial;color:#526581">${label}</td><td style="padding:10px 0;border-top:1px solid #dee7f1;color:#0c1c38;font:14px/1.5 Arial;word-break:break-word">${escape(value)}</td></tr>`).join('')}</table>` : ''}
<p style="font:14px Arial;color:#526581;margin:22px 0 0">Enquiry reference: <strong>${escape(reference)}</strong></p>
${internal ? `<div style="margin-top:25px"><a href="${link}" style="background:#0966cf;border-radius:24px;padding:14px 21px;display:inline-block;color:white;text-decoration:none;font:bold 14px Arial">${escape(action)} &nbsp; →</a></div>` : ''}</td></tr>
<tr><td style="padding:20px 28px;background:#f8faff;color:#566983;font:13px/1.7 Arial;border-top:1px solid #dee7f1">Najhum Technologies &nbsp; · &nbsp; <a href="${website}" style="color:#0966cf">najhumgroup.com</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text };
}
