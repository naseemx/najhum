import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";
import { unstable_cache } from 'next/cache';
import { PUBLISHED_PAGE_TTL } from '@/lib/published-content/constants';
import { prisma } from "@/lib/db/prisma";

// Keep a failed database read out of the cache while retaining successful sections.
function sitemapSection<T>(section: string, read: () => Promise<T>) {
  return unstable_cache(read, ['sitemap-section', section], { revalidate: PUBLISHED_PAGE_TTL })();
}

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = ["", "/about", "/contact", "/privacy-policy", "/terms-and-conditions", "/products", "/solutions", "/blogs", "/portfolio", "/platforms/iotrics", "/platforms/evoltics", "/platforms/cropifai"];
  const staticPages: MetadataRoute.Sitemap = routes.map(route => ({ url: `${siteConfig.url}${route}`, changeFrequency: "monthly", priority: route === "" ? 1 : .8 }));
  const [solutions, products, blogs, blogSettings, projects, portfolioSettings] = await Promise.allSettled([
    sitemapSection('solutions', () => prisma.solution.findMany({ where: { isListed: true, isDraft: false, contentMode: 'HTML', publishedRevisionId: { not: null } }, select: { slug: true, updatedAt: true } })),
    sitemapSection('products', () => prisma.product.findMany({ where: { isListed: true, isDraft: false, contentMode: 'HTML', publishedRevisionId: { not: null } }, select: { id: true, slug: true, updatedAt: true } })),
    sitemapSection('blogs', () => prisma.blogPost.findMany({ where: { isDraft: false, noIndex: false, publishedAt: { not: null } }, select: { slug: true, updatedAt: true } })),
    sitemapSection('blog-settings', () => prisma.blogSettings.findUnique({ where: { id: "main" }, select: { noIndex: true } })),
    sitemapSection('portfolio', () => prisma.portfolioProject.findMany({ where: { isDraft: false, noIndex: false, publishedAt: { not: null }, contentMode: "HTML", publishedRevisionId: { not: null } }, select: { slug: true, updatedAt: true } })),
    sitemapSection('portfolio-settings', () => prisma.portfolioSettings.findUnique({ where: { id: "main" }, select: { noIndex: true } })),
  ]);
  const solutionPages: MetadataRoute.Sitemap = solutions.status === "fulfilled" ? solutions.value.map(solution => ({ url: `${siteConfig.url}/solutions/${solution.slug}`, lastModified: solution.updatedAt, changeFrequency: "monthly", priority: .8 })) : [];
  const productPages: MetadataRoute.Sitemap = products.status === "fulfilled" ? products.value.map(product => ({ url: `${siteConfig.url}/products/${product.slug || product.id}`, lastModified: product.updatedAt, changeFrequency: "monthly", priority: .7 })) : [];
  const blogPages: MetadataRoute.Sitemap = blogs.status === "fulfilled" ? blogs.value.map(post => ({ url: `${siteConfig.url}/blogs/${post.slug}`, lastModified: post.updatedAt, changeFrequency: "monthly", priority: .7 })) : [];
  const projectPages: MetadataRoute.Sitemap = projects.status === "fulfilled" ? projects.value.map(project => ({ url: `${siteConfig.url}/portfolio/${project.slug}`, lastModified: project.updatedAt, changeFrequency: "monthly", priority: .7 })) : [];
  return [...staticPages.filter(page => !(blogSettings.status === "fulfilled" && blogSettings.value?.noIndex && page.url === `${siteConfig.url}/blogs`) && !(portfolioSettings.status === "fulfilled" && portfolioSettings.value?.noIndex && page.url === `${siteConfig.url}/portfolio`)), ...solutionPages, ...productPages, ...blogPages, ...projectPages];
}
