import { z } from 'zod';
import { siteConfig } from '@/config/site';

export const seoPath = z.string().max(220).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/, 'Use a public page path such as /solutions/cold-storage.');
const image = z.string().trim().max(2000).refine(value => {
  if (!value) return true;
  if (/[\s\\]/.test(value) || !/^(https:\/\/|\/(?!\/))/.test(value)) return false;
  try {
    const url = new URL(value, siteConfig.url);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}, 'Use an HTTPS image URL or a path starting with /.');

export type HeroHeading = { heading?: string; headingAccent?: string };

export const pageOverridesSchema = z.object({
  title: z.string().trim().max(200),
  description: z.string().trim().max(300),
  heading: z.string().trim().max(200).optional(),
  headingAccent: z.string().trim().max(200).optional(),
  socialTitle: z.string().trim().max(200),
  socialDescription: z.string().trim().max(300),
  socialImage: image,
  socialImageAlt: z.string().trim().max(200),
  canonicalPath: z.union([z.literal(''), seoPath]),
  noIndex: z.boolean(),
  excludeFromSitemap: z.boolean(),
});

export const seoSettingsSchema = z.object({
  pages: z.record(seoPath, pageOverridesSchema).refine(pages => Object.keys(pages).length <= 1500),
  defaultSocialImage: image,
  googleVerification: z.string().trim().max(200).regex(/^[\w-]*$/, 'Enter the verification token only.'),
  sitemapPaths: z.array(seoPath).max(5000).nullable(),
});
export type PageOverrides = z.infer<typeof pageOverridesSchema>;
export type SeoSettings = z.infer<typeof seoSettingsSchema>;
export const emptyPage: PageOverrides = {
  title: '', description: '', socialTitle: '', socialDescription: '', socialImage: '',
  socialImageAlt: '', canonicalPath: '', noIndex: false, excludeFromSitemap: false,
};
export const defaultSeoSettings: SeoSettings = {
  pages: {}, defaultSocialImage: '', googleVerification: '', sitemapPaths: null,
};
