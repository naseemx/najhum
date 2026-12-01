import { applySitemapSettings, getSeoSettings } from '@/lib/site-seo/server';
import { getAutomaticSitemap } from '@/lib/site-seo/sitemap';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const [entries, settings] = await Promise.all([getAutomaticSitemap(), getSeoSettings()]);
  return applySitemapSettings(entries, settings);
}
