import { connection } from 'next/server';
import { applySitemapSettings, getSeoSettings } from '@/lib/site-seo/server';
import { getAutomaticSitemap } from '@/lib/site-seo/sitemap';

export const revalidate = 43200;

export default async function sitemap() {
  const [entries, settings] = await Promise.all([getAutomaticSitemap(connection), getSeoSettings()]);
  return applySitemapSettings(entries, settings);
}
