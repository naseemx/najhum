import { expect, it, vi, afterEach } from 'vitest';
import { sample } from './sample';
import { defaults, sender, settingsSchema } from './templates';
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
