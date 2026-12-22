import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";
import { unstable_cache } from 'next/cache';
import { readListedRevisionDates } from '@/lib/published-content/queries';
import { PRODUCT_CONTENT_TAG, SOLUTION_CONTENT_TAG, BLOG_LIST_TAG, PORTFOLIO_LIST_TAG } from '@/lib/published-content/constants';
import { prisma } from "@/lib/db/prisma";

const sectionTags = {
  solutions: SOLUTION_CONTENT_TAG, products: PRODUCT_CONTENT_TAG,
  blogs: BLOG_LIST_TAG, 'blog-settings': BLOG_LIST_TAG,
  portfolio: PORTFOLIO_LIST_TAG, 'portfolio-settings': PORTFOLIO_LIST_TAG,
};

// Keep a failed database read out of the cache while retaining successful sections.
function sitemapSection<T>(section: keyof typeof sectionTags, read: () => Promise<T>) {
  return unstable_cache(read, ['sitemap-section-v3', section], { tags: [sectionTags[section]], revalidate: 43200 })();
}

export async function getAutomaticSitemap(onIncomplete?: () => Promise<void>): Promise<MetadataRoute.Sitemap> {
  const routes = ["", "/about", "/contact", "/privacy-policy", "/terms-and-conditions", "/products", "/solutions", "/blogs", "/portfolio", "/platforms/iotrics", "/platforms/evoltics", "/platforms/cropifai"];
  const staticPages: MetadataRoute.Sitemap = routes.map(route => ({ url: `${siteConfig.url}${route}` }));
  const [solutions, products, blogs, blogSettings, projects, portfolioSettings] = await Promise.allSettled([
    sitemapSection('solutions', () => readListedRevisionDates('solutions')),
    sitemapSection('products', () => readListedRevisionDates('products')),
    sitemapSection('blogs', () => prisma.blogPost.findMany({ where: { isDraft: false, noIndex: false, publishedAt: { not: null } }, select: { slug: true, updatedAt: true } })),
    sitemapSection('blog-settings', () => prisma.blogSettings.findUnique({ where: { id: "main" }, select: { noIndex: true } })),
    sitemapSection('portfolio', () => prisma.portfolioProject.findMany({ where: { isDraft: false, noIndex: false, publishedAt: { not: null }, contentMode: "HTML", publishedRevisionId: { not: null } }, select: { slug: true, publishedAt: true } })),
    sitemapSection('portfolio-settings', () => prisma.portfolioSettings.findUnique({ where: { id: "main" }, select: { noIndex: true } })),
  ]);
  if ([solutions, products, blogs, blogSettings, projects, portfolioSettings].some(section => section.status === 'rejected')) {
    await onIncomplete?.();
  }
  const solutionPages: MetadataRoute.Sitemap = solutions.status === "fulfilled" ? solutions.value.map(solution => ({ url: `${siteConfig.url}/solutions/${solution.slug}`, lastModified: solution.lastModified })) : [];
  const productPages: MetadataRoute.Sitemap = products.status === "fulfilled" ? products.value.map(product => ({ url: `${siteConfig.url}/products/${product.slug}`, lastModified: product.lastModified })) : [];
  const blogPages: MetadataRoute.Sitemap = blogs.status === "fulfilled" ? blogs.value.map(post => ({ url: `${siteConfig.url}/blogs/${post.slug}`, lastModified: post.updatedAt })) : [];
  const projectPages: MetadataRoute.Sitemap = projects.status === "fulfilled" ? projects.value.map(project => ({ url: `${siteConfig.url}/portfolio/${project.slug}`, lastModified: project.publishedAt ?? undefined })) : [];
  return [...staticPages.filter(page => !(blogSettings.status === "fulfilled" && blogSettings.value?.noIndex && page.url === `${siteConfig.url}/blogs`) && !(portfolioSettings.status === "fulfilled" && portfolioSettings.value?.noIndex && page.url === `${siteConfig.url}/portfolio`)), ...solutionPages, ...productPages, ...blogPages, ...projectPages];
}
