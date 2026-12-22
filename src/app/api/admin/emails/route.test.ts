import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { defaults } from '@/lib/contact-mail/templates';
import { readMailSettings } from '@/lib/contact-mail/settings';
import { PUT } from './route';

const db = vi.hoisted(() => ({ findUnique: vi.fn(), upsert: vi.fn() }));
vi.mock('@/lib/db/prisma', () => ({ prisma: { seoSettings: db } }));
vi.mock('@/lib/auth/jwt', () => ({ verifyToken: vi.fn(async () => ({sub:'admin'})) }));

function request(data: unknown, origin = 'https://example.test', signedIn = true) {
  return new NextRequest('https://example.test/api/admin/emails', {
    method: 'PUT', headers: {origin, ...(signedIn ? {authorization:'Bearer test'} : {})},
    body: JSON.stringify(data),
  });
}

beforeEach(() => vi.resetAllMocks());

it('uses defaults before first save and keeps the SEO row separate', async () => {
  db.findUnique.mockResolvedValueOnce(null);
  expect(await readMailSettings()).toEqual(defaults);
  const value = {...defaults,recipient:'team@example.com'};
  const response = await PUT(request(value));
  expect(response.status).toBe(200);
  expect(db.upsert).toHaveBeenCalledWith({
    where:{id:'contact-email-v1'}, create:{id:'contact-email-v1',value}, update:{value},
  });
  db.findUnique.mockResolvedValueOnce({value});
  expect(await readMailSettings()).toEqual(value);
});

it('rejects unauthenticated and cross-origin writes', async () => {
  expect((await PUT(request(defaults, undefined, false))).status).toBe(401);
  expect((await PUT(request(defaults,'https://other.test'))).status).toBe(403);
  expect(db.upsert).not.toHaveBeenCalled();
});
