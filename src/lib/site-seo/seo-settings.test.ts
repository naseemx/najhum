import { expect, it, vi } from 'vitest';
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
vi.mock('@/lib/db/prisma', () => ({ prisma: {} }));

import { buildMetadata } from '@/lib/seo';
import { applySeoSettings, applySitemapSettings } from './server';
import { defaultSeoSettings, emptyPage } from './schema';
import { readSitemapSelection, sitemapSelectionXml } from './xml';

it('round trips sitemap URLs and rejects URLs outside the site or with query strings', () => {
  const xml = sitemapSelectionXml(['/', '/products/example']);
  expect(readSitemapSelection(xml)).toEqual(['/', '/products/example']);
  expect(() => readSitemapSelection(xml.replace('najhumgroup.com', 'elsewhere.example'))).toThrow('Najhum');
  expect(() => readSitemapSelection(xml.replace('/example', '/example?page=2'))).toThrow('canonical');
});

it('applies metadata overrides while preserving existing noindex and article metadata', () => {
  const base = buildMetadata({ title: 'Original', description: 'Original description', path: '/blogs/example', noIndex: true });
  const adjusted = applySeoSettings({ ...base, openGraph: { ...base.openGraph, type: 'article' } }, '/blogs/example', {
    ...defaultSeoSettings,
    pages: { '/blogs/example': { ...emptyPage, title: 'New title', socialImage: '/preview.webp', socialImageAlt: 'Preview' } },
  });
  expect(adjusted).toMatchObject({
    title: { absolute: 'New title' }, description: 'Original description', robots: { index: false },
    openGraph: { type: 'article', title: 'New title', images: [{ url: 'https://najhumgroup.com/preview.webp', alt: 'Preview' }] },
  });
});

it('filters the eligible sitemap, never adds private URLs, and keeps generated dates', () => {
  const entries = ['/', '/about', '/products', '/contact'].map(path => ({ url: `https://najhumgroup.com${path}`, lastModified: '2026-12-01' }));
  expect(applySitemapSettings(entries, {
    ...defaultSeoSettings,
    pages: {
      '/about': { ...emptyPage, noIndex: true },
      '/products': { ...emptyPage, canonicalPath: '/solutions' },
    },
    sitemapPaths: ['/', '/about', '/products', '/admin'],
  })).toEqual([entries[0]]);
});
