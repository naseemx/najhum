import { readMailSettings } from '@/lib/contact-mail/settings';
import EmailEditor from './EmailEditor';

export const metadata = { title: 'Contact emails' };

export default async function EmailsPage() {
  const settings = await readMailSettings();
  return <EmailEditor initial={settings} configured={Boolean(process.env.SMTP_PASS)} />;
}
