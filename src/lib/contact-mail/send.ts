import nodemailer from 'nodemailer';
import { readMailSettings } from './settings';
import { renderEmail, sender, type Enquiry } from './templates';

export async function sendContactEmails(lead: Enquiry, id: string) {
  const pass = process.env.SMTP_PASS;
  if (!pass) {
    console.error('[CONTACT_MAIL] SMTP_PASS missing', { id });
    return;
  }
  try {
    const settings = await readMailSettings();
    const transport = nodemailer.createTransport({
      host: 'mail.najhumgroup.com', port: 587, secure: false, requireTLS: true,
      auth: { user: sender, pass }, connectionTimeout: 10000, greetingTimeout: 10000,
      socketTimeout: 15000, disableFileAccess: true, disableUrlAccess: true,
    });
    await Promise.all((['team', 'customer'] as const).map(async audience => {
      try {
        await transport.sendMail({
          from: { name: 'Najhum Technologies', address: sender },
          to: audience === 'team' ? settings.recipient : lead.email,
          replyTo: audience === 'team' ? lead.email : settings.recipient,
          ...renderEmail(settings, audience, lead),
        });
      } catch (error) {
        const code = error instanceof Error && 'code' in error ? error.code : 'unknown';
        console.error('[CONTACT_MAIL] Delivery failed', { id, audience, code });
      }
    }));
  } catch {
    console.error('[CONTACT_MAIL] Could not prepare emails', { id });
  }
}
