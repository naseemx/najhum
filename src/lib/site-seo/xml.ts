import { parseDocument } from 'htmlparser2';
import { getChildren, textContent } from 'domutils';
import { isTag } from 'domhandler';
import { siteConfig } from '@/config/site';
import { seoPath } from './schema';

export function sitemapSelectionXml(paths: string[]) {
  const entries = paths.map(path => `  <url><loc>${siteConfig.url}${path === '/' ? '' : path}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>'].join('\n');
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
