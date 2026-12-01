import SeoSettingsForm from '@/components/admin/seo/SeoSettingsForm';
import { readSeoSettings } from '@/lib/site-seo/server';
import { getAutomaticSitemap } from '@/lib/site-seo/sitemap';

export const metadata = { title: 'SEO settings' };

export default async function SeoSettingsPage() {
  try {
    const [settings, sitemap] = await Promise.all([readSeoSettings(), getAutomaticSitemap()]);
    return <SeoSettingsForm settings={settings} publicPaths={sitemap.map(item => new URL(item.url).pathname)} />;
  } catch {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
      Could not load SEO settings. Check the database connection and apply database/seo-settings.sql if this is the first setup.
    </p>;
  }
}
