import { cache } from 'react';
import { prisma } from '@/lib/db/prisma';
import { blogInputSchema, blogSettingsSchema } from './schema';
import { articleText, sanitizeBlogContent } from './content';
import { apiErrors } from '@/lib/utils/api-error';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { BLOG_LIST_TAG, PUBLISHED_PAGE_TTL } from '@/lib/published-content/constants';
export const publicBlogWhere = { isDraft: false, publishedAt: { not: null } } as const;
export const getBlogSettings = cache(async () => blogSettingsSchema.parse(await prisma.blogSettings.findUnique({ where: { id: 'main' } }) ?? {}));
export const getPublishedPost = cache((slug: string) => prisma.blogPost.findFirst({ where: { slug, ...publicBlogWhere } }));
const SOLUTION_ARTICLES_TAG = 'solution-related-articles';

export async function getPublishedArticleOptions() {
    try {
        return await prisma.blogPost.findMany({
            where: publicBlogWhere,
            select: { id: true, title: true },
            orderBy: [{ title: 'asc' }, { id: 'asc' }],
        });
    } catch {
        return null;
    }
}

export async function getSelectedArticles(ids: readonly string[] = []) {
    if (!ids.length) return [];
    try {
        const articles = await unstable_cache(
            (selectedIds: string[]) => prisma.blogPost.findMany({
                where: { ...publicBlogWhere, id: { in: selectedIds } },
                select: { id: true, title: true, slug: true },
            }),
            ['solution-related-articles-v1'],
            { tags: [SOLUTION_ARTICLES_TAG], revalidate: PUBLISHED_PAGE_TTL },
        )([...ids].sort());
        const byId = new Map(articles.map(article => [article.id, article]));
        return ids.flatMap(id => {
            const article = byId.get(id);
            return article ? [article] : [];
        });
    } catch {
        return [];
    }
}

export function prepareBlog(input: unknown) {
    const data = blogInputSchema.parse(input);
    data.content = sanitizeBlogContent(data.content);
    if (!data.isDraft && (!articleText(data.content) || !data.excerpt))
        throw apiErrors.badRequest('Add article content and an excerpt before publishing.');
    if (!data.isDraft && data.coverImage && !data.coverAlt)
        throw apiErrors.badRequest('Add an image description before publishing.');
    return data;
}
export function refreshBlog(...slugs: string[]) {
    revalidateTag(BLOG_LIST_TAG, { expire: 0 });
    revalidateTag(SOLUTION_ARTICLES_TAG, { expire: 0 });
    revalidatePath('/blogs');
    revalidatePath('/sitemap.xml');
    revalidatePath('/admin/blogs');
    // Article pages include the latest related stories.
    if (slugs.length) revalidatePath('/blogs/[slug]', 'page');
    for (const slug of new Set(slugs))
        revalidatePath(`/blogs/${slug}`);
}
