import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { Metadata, MetadataRoute } from 'next';
import { prisma } from '@/lib/db/prisma';
import { absoluteSiteUrl, buildMetadata, type PageSeo } from '@/lib/seo';
import { fixedPageSeo } from '@/content/page-seo';
import { siteConfig } from '@/config/site';
import { defaultSeoSettings, seoSettingsSchema, type SeoSettings } from './schema';

export const SEO_TAG = 'site-seo-settings';
export async function readSeoSettings(): Promise<SeoSettings> {
  const record = await prisma.seoSettings.findUnique({ where: { id: 'main' }, select: { value: true } });
  return record ? seoSettingsSchema.parse(record.value) : defaultSeoSettings;
}

const cachedSeoSettings = unstable_cache(readSeoSettings, [SEO_TAG], { tags: [SEO_TAG], revalidate: 86400 });
export const getSeoSettings = cache(async (): Promise<SeoSettings> => {
  try { return await cachedSeoSettings(); }
  catch { return defaultSeoSettings; }
});

const fixedPaths = new Set(fixedPageSeo.map(page => page.path));

export async function getFixedPageOverrides(path: string) {
  return fixedPaths.has(path) ? (await getSeoSettings()).pages[path] : undefined;
}

export function applyFixedPageCopy(seo: PageSeo, overrides?: { title?: string; description?: string }): PageSeo {
  return { ...seo, title: overrides?.title || seo.title, description: overrides?.description || seo.description };
}

export function getProductsDescription(settings: SeoSettings): string | undefined {
  return settings.pages['/products']?.description || undefined;
}

export function applySeoSettings(metadata: Metadata, path: string, settings: SeoSettings): Metadata {
  // Content editors own the metadata for their pages.
  const page = path === '/' ? settings.pages['/'] : undefined;
  const copy = fixedPaths.has(path) ? settings.pages[path] : undefined;
  const canonical = page?.canonicalPath ? absoluteSiteUrl(page.canonicalPath) : undefined;
  const socialTitle = page?.socialTitle || copy?.title;
  const description = path === '/products' ? getProductsDescription(settings) : copy?.description;
  const socialDescription = page?.socialDescription || description;
  const images = metadata.openGraph?.images;
  const firstImage = Array.isArray(images) ? images[0] : images;
  const firstUrl = typeof firstImage === 'object' && 'url' in firstImage ? firstImage.url : firstImage;
  const image = page?.socialImage || (String(firstUrl) === siteConfig.ogImage ? settings.defaultSocialImage : '');
  const imageUrl = image ? absoluteSiteUrl(image) : undefined;
  const alt = page?.socialImageAlt;
  const socialImages = imageUrl
    ? [{ url: imageUrl, alt: alt || socialTitle || (typeof firstImage === 'object' && 'alt' in firstImage ? firstImage.alt : undefined) }]
    : alt && firstUrl ? [{ url: firstUrl, alt }] : undefined;
  const robots = typeof metadata.robots === 'object' ? metadata.robots : undefined;
  const googleBot = typeof robots?.googleBot === 'object' ? robots.googleBot : undefined;

  return {
    ...metadata,
    ...(copy?.title && { title: { absolute: copy.title } }),
    ...(description && { description }),
    ...(canonical && { alternates: { ...metadata.alternates, canonical } }),
    ...(page?.noIndex && { robots: { ...robots, index: false, googleBot: { ...googleBot, index: false } } }),
    ...(path === '/' && settings.googleVerification && { verification: { ...metadata.verification, google: settings.googleVerification } }),
    openGraph: {
      ...metadata.openGraph,
      ...(canonical && { url: canonical }),
      ...(socialTitle && { title: socialTitle }),
      ...(socialDescription && { description: socialDescription }),
      ...(socialImages && { images: socialImages }),
    },
    twitter: {
      ...metadata.twitter,
      ...(socialTitle && { title: socialTitle }),
      ...(socialDescription && { description: socialDescription }),
      ...(socialImages && { images: socialImages }),
    },
  };
}


export async function withSiteSeo(metadata: Metadata, path: string) {
  return applySeoSettings(metadata, path, await getSeoSettings());
}

export function managedPageMetadata(seo: PageSeo) {
  return withSiteSeo(buildMetadata(seo), seo.path);
}

export function applySitemapSettings(entries: MetadataRoute.Sitemap, settings: SeoSettings): MetadataRoute.Sitemap {
  const selection = settings.sitemapPaths === null ? null : new Set(settings.sitemapPaths);
  return entries.filter(({ url }) => {
    const path = new URL(url).pathname;
    const page = path === '/' ? settings.pages['/'] : undefined;
    return !page?.noIndex && !page?.excludeFromSitemap &&
      (!page?.canonicalPath || page.canonicalPath === path) && (selection === null || selection.has(path));
  });
}
