import { expect, it, vi, afterEach } from 'vitest';
import { sample } from './sample';
import { defaults, renderEmail, sender, settingsSchema } from './templates';
import { sendContactEmails } from './send';

const mocks = vi.hoisted(() => ({ sendMail: vi.fn(), read: vi.fn() }));
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: mocks.sendMail }) } }));
vi.mock('./settings', () => ({ readMailSettings: mocks.read }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.resetAllMocks(); });

it('sends independent messages with admin overrides, safe HTML and correct replies', async () => {
  vi.stubEnv('SMTP_PASS', 'mock');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.read.mockResolvedValue({ ...defaults, recipient: 'new@example.com', customer: { ...defaults.customer, subject: 'Custom confirmation' } });
  mocks.sendMail.mockRejectedValueOnce(new Error('smtp unavailable'));
  await sendContactEmails({ ...sample, goals: '<img src=x>' }, 'sample');
  expect(mocks.sendMail).toHaveBeenCalledTimes(2);
  const [team, customer] = mocks.sendMail.mock.calls.map(([mail]) => mail);
  expect(team).toMatchObject({ to: 'new@example.com', replyTo: sample.email, from: { address: sender } });
  expect(team.html).toContain('&lt;img src=x&gt;');
  expect(customer).toMatchObject({ to: sample.email, replyTo: 'new@example.com', subject: 'Custom confirmation' });
  expect(customer.html).not.toContain('img src=x');
  expect(customer.text).not.toContain(sample.email);
});

it('rejects extra recipients and header injection', () => {
  expect(settingsSchema.safeParse({...defaults,recipient:'a@example.com,b@example.com'}).success).toBe(false);
  expect(settingsSchema.safeParse({...defaults,team:{...defaults.team,subject:'Hello\r\nBcc: other@example.com'}}).success).toBe(false);
});

it('embeds the PNG in both MIME messages and keeps the receipt transactional', async () => {
  vi.stubEnv('SMTP_PASS', 'mock');
  mocks.read.mockResolvedValue(defaults);
  mocks.sendMail.mockClear();
  await sendContactEmails(sample, 'lead1234567890');
  const { default: nodemailer } = await vi.importActual<typeof import('nodemailer')>('nodemailer');
  const stream = nodemailer.createTransport({ streamTransport: true, buffer: true, disableFileAccess: true, disableUrlAccess: true });
  expect(mocks.sendMail).toHaveBeenCalledTimes(2);
  for (const [mail] of mocks.sendMail.mock.calls) {
    const { cid, content } = mail.attachments[0];
    expect(content.subarray(1, 4).toString()).toBe('PNG');
    expect(mail.html).toContain('src="cid:' + cid + '"');
    expect(mail.html).not.toMatch(/<img[^>]+src="(?:https?:|data:)/);
    expect(content.readUInt32BE(16)).toBe(236);
    expect(content.readUInt32BE(20)).toBe(84);
    expect(renderEmail(defaults, 'customer', sample).html).toContain('data:image/png;base64,' + content.toString('base64'));
    expect(mail.text).toContain('NJ-1234567890');
    const mime = (await stream.sendMail(mail)).message.toString();
    expect(mime.replace(/\s/g, '')).toContain(content.toString('base64'));
    expect(mime).toContain('multipart/related');
    expect(mime).toContain('Content-ID: <' + cid + '>');
    const imagePart = mime.slice(mime.indexOf('Content-Type: image/png'));
    expect(imagePart).toContain('Content-Disposition: inline');
    expect(imagePart.toLowerCase()).toContain('x-attachment-id: ' + cid);
    expect(imagePart).not.toMatch(/(?:file)?name=/i);
    const htmlPart = mime.split('Content-Type: text/html')[1].split('\r\n--')[0];
    expect(htmlPart).toContain('Content-Transfer-Encoding: base64');
    const html = Buffer.from(htmlPart.split('\r\n\r\n')[1], 'base64').toString();
    expect(html).toContain('src="cid:' + cid + '"');
    expect(mime).toContain('Content-Type: image/png');
  }
  const [team, customer] = mocks.sendMail.mock.calls.map(([message]) => message);
  expect(team.html).toContain('/admin/customers');
  expect(customer.html + customer.text).not.toMatch(/Explore our solutions|\/solutions|\/admin/);
});
