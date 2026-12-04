import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import SolutionPage from './page';

const readArticles = vi.hoisted(() => vi.fn());
vi.mock('@/lib/blog/server', () => ({ getSelectedArticles: readArticles }));
vi.mock('@/lib/site-seo/server', () => ({ withSiteSeo: vi.fn() }));
vi.mock('@/lib/published-content/navigation', () => ({
  getPublishedPageForNavigation: async () => ({
    slug: 'cold-chain',
    revisionId: 'published-revision',
    document: { metadata: { title: 'Cold Chain', slug: 'cold-chain', seoTitle: 'Cold Chain', metaDescription: 'Cold Chain monitoring', relatedArticleIds: ['article-1'] } },
  }),
}));
vi.mock('@/components/solutions/published/PublishedHtml', () => ({
  default: () => <h1>Published ZIP content</h1>,
}));

const renderSolution = async () => renderToStaticMarkup(await SolutionPage({ params: Promise.resolve({ slug: 'cold-chain' }) }));

it('renders the selected article link after the published ZIP content', async () => {
  readArticles.mockResolvedValueOnce([{ id: 'article-1', title: 'Cold chain monitoring', slug: 'cold-chain-monitoring' }]);
  const html = await renderSolution();
  expect(readArticles).toHaveBeenCalledWith(['article-1']);
  expect(html).toContain('href="/blogs/cold-chain-monitoring">Cold chain monitoring</a>');
  expect(html.indexOf('Published ZIP content')).toBeLessThan(html.indexOf('Related articles'));
});

it('omits the block when the selected articles are no longer published', async () => {
  readArticles.mockResolvedValueOnce([]);
  expect(await renderSolution()).not.toContain('solution-related-heading');
});
