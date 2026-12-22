import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const posts = Array.from({ length: 25 }, (_, index) => ({
    id: String(index + 1),
    slug: `article-${index + 1}`,
    title: `Article ${index + 1}`,
    category: 'Monitoring',
    noIndex: false,
}));

vi.mock('next/cache', () => ({ unstable_cache: (query: unknown) => query }));
vi.mock('@/lib/db/prisma', () => ({
    prisma: { blogPost: {
        findMany: vi.fn(async (options: { distinct?: string[]; take?: number; skip?: number }) => {
            if (options.distinct) return [{ category: 'Monitoring' }];
            return options.take ? posts.slice(options.skip, (options.skip ?? 0) + options.take) : posts;
        }),
        count: vi.fn(async () => posts.length),
    } },
}));
vi.mock('@/lib/blog/server', () => ({
    getBlogSettings: async () => ({ heading: 'Journal', introduction: 'Articles' }),
    publicBlogWhere: { isDraft: false, publishedAt: { not: null } },
}));
vi.mock('@/lib/site-seo/server', () => ({ withSiteSeo: (metadata: unknown) => metadata }));
vi.mock('@/components/blog/BlogArticle', () => ({
    PostCard: ({ post }: { post: { title: string } }) => post.title,
}));

import BlogsPage from '@/app/(website)/blogs/listing';

it('renders paginated cards on the first page without the All articles link list', async () => {
    const html = renderToStaticMarkup(await BlogsPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('href="/blogs?page=2"');
    expect(html).toContain('Article 1');
    expect(html).not.toContain('id="journal-archive-heading"');
});

it('keeps ordinary pagination links on later pages', async () => {
    const html = renderToStaticMarkup(await BlogsPage({ searchParams: Promise.resolve({ page: '2' }) }));
    expect(html).toContain('href="/blogs?page=3"');
    expect(html).toContain('Page 2 of 3');
    expect(html).not.toContain('id="journal-archive-heading"');
});
