import { Prisma } from '@prisma/client';
import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  cache: vi.fn<(read: unknown, keys: string[], options: unknown) => unknown>(read => read),
}));
vi.mock('@/lib/db/prisma', () => ({ prisma: { $queryRaw: mocks.query } }));
vi.mock('next/cache', () => ({ unstable_cache: mocks.cache }));

import { getPublishedAssets, getPublishedPage } from './queries';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.mockResolvedValue([]);
});

const statement = () => {
  const [parts, ...values] = mocks.query.mock.calls[0];
  const query = Prisma.sql(parts, ...values);
  return { sql: query.text, values: query.values };
};

it('shares the existing publication invalidation tag across both projections', async () => {
  await getPublishedPage('products', 'meter');
  await getPublishedAssets('products', 'meter', 'live');
  expect(mocks.cache.mock.calls.map(([, keys, options]) => [keys, options])).toEqual([
    [['public-page-projection-v1'], { tags: ['published-page:products:meter'], revalidate: 86400 }],
    [['public-assets-projection-v1'], { tags: ['published-page:products:meter'], revalidate: 86400 }],
  ]);
});

it('keeps unlisted direct links and selects the current owned revision without returning source assets', async () => {
  mocks.query.mockResolvedValue([{ isListed: false, noIndex: true, revisionId: 'live', document: { html: 'content', hasCss: true, scriptCount: 2 } }]);
  expect(await getPublishedPage('products', 'meter')).toMatchObject({ isListed: false, noIndex: true });
  const { sql } = statement();
  expect(sql).toContain('r."productId" = p."id"');
  expect(sql).toContain('r."id" = p."publishedRevisionId"');
  expect(sql).toContain('NOT p."isDraft"');
  expect(sql).not.toContain('r."document" AS');
});

it('requires the exact current revision for assets and requests only CSS and scripts', async () => {
  expect(await getPublishedAssets('portfolio', 'campus', 'old')).toBeNull();
  const { sql, values } = statement();
  expect(sql).toContain('r."projectId" = p."id"');
  expect(sql).toContain('r."id" = p."publishedRevisionId"');
  expect(sql).toContain('r."document"->>\'css\'');
  expect(sql).not.toContain('metadata');
  expect(values).toContain('old');
});
