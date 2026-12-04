import { aboutContent } from '@/content/about';
import { evolticsContent } from '@/content/evoltics';
import { homeContent } from '@/content/home';
import { iotricsContent } from '@/content/iotrics';
import { cropifaiHeading, pageSeo } from '@/content/page-seo';
import SeoSettingsForm from '@/components/admin/seo/SeoSettingsForm';
import { applySitemapSettings, readSeoSettings } from '@/lib/site-seo/server';
import { getAutomaticSitemap } from '@/lib/site-seo/sitemap';
import { sitemapPreviewXml } from '@/lib/site-seo/xml';

export const metadata = { title: 'SEO settings' };

const fixedPages = [
  { label: 'Home', ...pageSeo.home, heading: homeContent.hero.titlePart1, headingAccent: homeContent.hero.titlePart2 },
  { label: 'About', ...pageSeo.about, heading: aboutContent.hero.titlePart1, headingAccent: aboutContent.hero.titlePart2 },
  { label: 'IoTRICs', ...pageSeo.iotrics, heading: iotricsContent.hero.title.line1, headingAccent: iotricsContent.hero.title.line2 },
  { label: 'EVOLTICS', ...pageSeo.evoltics, heading: evolticsContent.hero.title.line1, headingAccent: evolticsContent.hero.title.line2 },
  { label: 'cropifAI', ...pageSeo.cropifai, ...cropifaiHeading },
];

export default async function SeoSettingsPage() {
  try {
    const [settings, sitemap] = await Promise.all([readSeoSettings(), getAutomaticSitemap()]);
    const automatic = applySitemapSettings(sitemap, { ...settings, sitemapPaths: null });
    return <SeoSettingsForm settings={settings} fixedPages={fixedPages} automaticXml={sitemapPreviewXml(automatic)} automaticCount={automatic.length} />;
  } catch {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
      Could not load SEO settings. Check the database connection and apply database/seo-settings.sql if this is the first setup.
    </p>;
  }
}
