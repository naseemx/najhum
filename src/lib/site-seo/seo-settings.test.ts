import { expect, it, vi } from 'vitest';
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
const db = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  blogPost: { findMany: vi.fn() },
  blogSettings: { findUnique: vi.fn() },
  portfolioProject: { findMany: vi.fn() },
  portfolioSettings: { findUnique: vi.fn() },
}));
vi.mock('@/lib/db/prisma', () => ({ prisma: db }));

import { buildMetadata } from '@/lib/seo';
import { applySeoSettings, applySitemapSettings } from './server';
import { defaultSeoSettings, emptyPage, seoSettingsSchema } from './schema';
import { getAutomaticSitemap } from './sitemap';
import { readSitemapSelection, sitemapPreviewXml, sitemapSelectionXml } from './xml';

it('round trips sitemap URLs and rejects URLs outside the site or with query strings', () => {
  const xml = sitemapSelectionXml(['/', '/products/example']);
  expect(readSitemapSelection(xml)).toEqual(['/', '/products/example']);
  expect(() => readSitemapSelection(xml.replace('najhumgroup.com', 'elsewhere.example'))).toThrow('Najhum');
  expect(() => readSitemapSelection(xml.replace('/example', '/example?page=2'))).toThrow('canonical');
});

it('keeps CMS-authored metadata when an old dashboard override exists', () => {
  const base = buildMetadata({ title: 'Original', description: 'Original description', path: '/blogs/example', noIndex: true });
  const adjusted = applySeoSettings({ ...base, openGraph: { ...base.openGraph, type: 'article' } }, '/blogs/example', {
    ...defaultSeoSettings,
    pages: { '/blogs/example': { ...emptyPage, title: 'New title', socialImage: '/preview.webp', socialImageAlt: 'Preview' } },
  });
  expect(adjusted).toMatchObject({
    title: 'Original', description: 'Original description', robots: { index: false },
    openGraph: { type: 'article', title: 'Original | Najhum' },
  });
});

it('filters the eligible sitemap, never adds private URLs, and keeps generated dates', () => {
  const entries = ['/', '/about', '/products', '/contact'].map(path => ({ url: `https://www.najhumgroup.com${path}`, lastModified: '2026-12-01' }));
  expect(applySitemapSettings(entries, {
    ...defaultSeoSettings,
    pages: {
      '/': { ...emptyPage, excludeFromSitemap: true },
      '/products': { ...emptyPage, noIndex: true },
    },
    sitemapPaths: ['/', '/about', '/products', '/admin'],
  })).toEqual([entries[1], entries[2]]);
});

it('still applies the homepage title and description', () => {
  const base = buildMetadata({ title: 'Original', description: 'Original description', path: '/' });
  const adjusted = applySeoSettings(base, '/', {
    ...defaultSeoSettings,
    googleVerification: 'verification-token',
    pages: { '/': { ...emptyPage, title: 'Home title', description: 'Home description' } },
  });
  expect(adjusted).toMatchObject({
    title: { absolute: 'Home title' },
    description: 'Home description',
    openGraph: { title: 'Home title', description: 'Home description', url: 'https://www.najhumgroup.com/' },
    alternates: { canonical: 'https://www.najhumgroup.com/' },
    verification: { google: 'verification-token' },
  });
});

it('accepts heading overrides while preserving settings saved before the new fields existed', () => {
  const saved = seoSettingsSchema.parse({
    ...defaultSeoSettings,
    pages: {
      '/': { ...emptyPage, title: 'Existing homepage' },
      '/platforms/iotrics': {
        ...emptyPage,
        title: 'New platform title',
        description: 'The full platform description.',
        heading: 'IoTRICs',
        headingAccent: 'Industrial IoT platform',
      },
    },
  });
  expect(saved.pages['/'].heading).toBeUndefined();
  expect(saved.pages['/platforms/iotrics']).toMatchObject({
    heading: 'IoTRICs', headingAccent: 'Industrial IoT platform',
  });
  const base = buildMetadata({ title: 'Original', description: 'Original description', path: '/platforms/iotrics' });
  expect(applySeoSettings(base, '/platforms/iotrics', saved)).toMatchObject({
    title: { absolute: 'New platform title' },
    description: 'The full platform description.',
    openGraph: { title: 'New platform title', description: 'The full platform description.' },
    alternates: { canonical: 'https://www.najhumgroup.com/platforms/iotrics' },
  });
});

it('uses live content dates in sitemap XML and leaves undated routes without a fabricated date', async () => {
  const solutionDate = new Date('2026-11-30T12:00:00Z');
  const productDate = new Date('2026-12-01T12:00:00Z');
  const blogDate = new Date('2026-12-02T12:00:00Z');
  const portfolioDate = new Date('2026-12-03T12:00:00Z');
  db.$queryRaw
    .mockResolvedValueOnce([{ slug: 'monitoring', lastModified: solutionDate }])
    .mockResolvedValueOnce([{ slug: 'meter', lastModified: productDate }]);
  db.blogPost.findMany.mockResolvedValue([{ slug: 'article', updatedAt: blogDate }]);
  db.portfolioProject.findMany.mockResolvedValue([{ slug: 'case-study', publishedAt: portfolioDate }]);
  const sitemap = await getAutomaticSitemap();
  const byPath = new Map(sitemap.map(entry => [new URL(entry.url).pathname, entry.lastModified]));
  expect(byPath.get('/about')).toBeUndefined();
  expect(byPath.get('/solutions/monitoring')).toEqual(solutionDate);
  expect(byPath.get('/products/meter')).toEqual(productDate);
  expect(byPath.get('/blogs/article')).toEqual(blogDate);
  expect(byPath.get('/portfolio/case-study')).toEqual(portfolioDate);

  for (const [strings, join] of db.$queryRaw.mock.calls) {
    expect(strings.join('')).toContain('r."createdAt" AS "lastModified"');
    expect(strings.join('')).toContain('r."id" = p."publishedRevisionId"');
    expect(join.sql).toContain('JOIN');
  }
  expect(sitemap.every(entry => !('changeFrequency' in entry) && !('priority' in entry))).toBe(true);
  const xml = sitemapPreviewXml(sitemap);
  expect(xml.match(/<lastmod>/g)).toHaveLength(4);
  expect(xml).not.toMatch(/<changefreq>|<priority>/);
});

it('uses the Supabase description only on the products listing', () => {
  const settings = {
    ...defaultSeoSettings,
    pages: { '/products': { ...emptyPage, title: 'Old override', description: 'Browse Najhum sensors.' } },
  };
  const listing = buildMetadata({ title: 'Catalogue', description: 'Default description', path: '/products' });
  expect(applySeoSettings(listing, '/products', settings)).toMatchObject({
    title: 'Catalogue',
    description: 'Browse Najhum sensors.',
    openGraph: { description: 'Browse Najhum sensors.' },
    twitter: { description: 'Browse Najhum sensors.' },
  });
  const detail = buildMetadata({ title: 'Sensor', description: 'A product description.', path: '/products/sensor' });
  expect(applySeoSettings(detail, '/products/sensor', settings).description).toBe('A product description.');
});
