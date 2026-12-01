import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanUnusedImportAssets } from './storage-cleanup';
import { metadataSchema, type ImportedDocument } from './types';

const mocks = vi.hoisted(() => ({ query: vi.fn(), deleteR2: vi.fn(), deleteBlob: vi.fn() }));
vi.mock('@/lib/db/prisma', () => ({ prisma: { $queryRaw: mocks.query } }));
vi.mock('@/lib/storage/r2', () => ({ deleteFromR2: mocks.deleteR2 }));
vi.mock('@vercel/blob', () => ({ del: mocks.deleteBlob }));

const base = 'https://media.example.com';
const retained = base + '/solutions/imports/retained.webp';
const unused = base + '/products/imports/unused.webp';
const blob = 'https://store.public.blob.vercel-storage.com/portfolio/imports/unused.webp';
const external = 'https://other.example.com/test.webp';

const document: ImportedDocument = {
  schemaVersion: 1, html: '', css: '', scripts: [],
  metadata: metadataSchema.parse({ title: 'Test', slug: 'test', seoTitle: 'Test', coverImage: blob, socialImage: external }),
  assets: [retained, unused].map(url => ({ path: url, url, storageKey: url, type: 'image/webp', size: 10 })),
  warnings: [], sourceName: 'index.html', checksum: 'test',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('R2_PUBLIC_URL', base);
});
afterEach(() => vi.unstubAllEnvs());

it('looks up only owned candidate URLs and deletes only those absent from the reference results', async () => {
  mocks.query.mockResolvedValue([{ url: retained }]);
  await cleanUnusedImportAssets([document]);
  expect(mocks.query).toHaveBeenCalledTimes(1);
  expect(JSON.parse(mocks.query.mock.calls[0][1])).toEqual([retained, unused, blob]);
  expect(mocks.deleteR2).toHaveBeenCalledExactlyOnceWith('products/imports/unused.webp');
  expect(mocks.deleteBlob).toHaveBeenCalledExactlyOnceWith(blob);
});

it('keeps every asset when the reference check fails', async () => {
  mocks.query.mockRejectedValue(new Error('Database unavailable'));
  await expect(cleanUnusedImportAssets([document])).rejects.toThrow('Database unavailable');
  expect(mocks.deleteR2).not.toHaveBeenCalled();
  expect(mocks.deleteBlob).not.toHaveBeenCalled();
});
