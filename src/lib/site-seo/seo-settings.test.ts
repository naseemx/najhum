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
