import type { MetadataRoute } from 'next';
import { parseDocument } from 'htmlparser2';
import { getChildren, textContent } from 'domutils';
import { isTag } from 'domhandler';
import { siteConfig } from '@/config/site';
import { seoPath } from './schema';

const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
const urlset = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

export function sitemapPreviewXml(sitemap: MetadataRoute.Sitemap) {
  const entries = sitemap.flatMap(({ url, lastModified, changeFrequency, priority }) => [
    '  <url>',
    `    <loc>${escapeXml(url)}</loc>`,
    ...(lastModified ? [`    <lastmod>${escapeXml(lastModified instanceof Date ? lastModified.toISOString() : lastModified)}</lastmod>`] : []),
    ...(changeFrequency ? [`    <changefreq>${changeFrequency}</changefreq>`] : []),
    ...(priority === undefined ? [] : [`    <priority>${priority}</priority>`]),
    '  </url>',
  ]);
  return [xmlHeader, urlset, ...entries, '</urlset>'].join('\n');
}

export function sitemapSelectionXml(paths: string[]) {
  return sitemapPreviewXml(paths.map(path => ({ url: `${siteConfig.url}${path === '/' ? '' : path}` })));
}

export function readSitemapSelection(xml: string) {
  if (/<!\s*(?:doctype|entity)/i.test(xml)) throw new Error('Use a sitemap URL set without a DOCTYPE or entity declarations.');
  const roots = parseDocument(xml, { xmlMode: true }).children.filter(isTag);
  if (roots.length !== 1 || roots[0].name !== 'urlset' || !/<\/urlset>\s*$/.test(xml.trim())) {
    throw new Error('Paste a sitemap XML document with a single <urlset> root.');
  }
  const paths = getChildren(roots[0]).filter(isTag).map(entry => {
    const locations = getChildren(entry).filter(node => isTag(node) && node.name === 'loc');
    if (entry.name !== 'url' || locations.length !== 1 || getChildren(locations[0]).some(isTag)) {
      throw new Error('Each sitemap entry needs a single <url><loc>…</loc></url>.');
    }
    const location = textContent(locations[0]).trim();
    if (location !== siteConfig.url && !location.startsWith(siteConfig.url + '/')) {
      throw new Error('Every sitemap URL must use the Najhum website domain.');
    }
    const path = location.slice(siteConfig.url.length) || '/';
    if (!seoPath.safeParse(path).success) throw new Error('Use canonical page URLs without queries, fragments or trailing slashes.');
    return path;
  });
  if (!paths.length || paths.length > 5000) throw new Error('Include between 1 and 5,000 sitemap URLs.');
  return [...new Set(paths)];
}
