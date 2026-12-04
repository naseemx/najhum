import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import ProductPage from './page';

const mocks = vi.hoisted(() => ({
  getPublishedPage: vi.fn(),
  getCategories: vi.fn(),
}));

vi.mock('@/lib/published-content/navigation', () => ({ getPublishedPageForNavigation: mocks.getPublishedPage }));
vi.mock('@/lib/products/catalog', () => ({
  getRelatedCatalogProducts: async () => [],
  getProductCardCategories: mocks.getCategories,
}));
vi.mock('@/lib/site-seo/server', () => ({ withSiteSeo: vi.fn() }));
vi.mock('@/components/solutions/published/PublishedHtml', () => ({
  default: () => <h1>Published product ZIP content</h1>,
}));
vi.mock('@/components/products/ImportedProduct', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

async function renderProduct(metadata: Record<string, unknown>) {
  mocks.getPublishedPage.mockResolvedValue({
    id: 'product-1', slug: 'meter', revisionId: 'revision-1',
    document: { metadata: { title: 'Meter', slug: 'meter', seoTitle: 'Smart meter', metaDescription: '', ...metadata } },
  });
  mocks.getCategories.mockResolvedValue([
    { id: 'energy', name: 'Energy Monitoring' },
    { id: 'wireless', name: 'Wireless Sensors' },
    { id: 'other', name: 'Unrelated' },
  ]);
  const html = renderToStaticMarkup(await ProductPage({ params: Promise.resolve({ slug: 'meter' }) }));
  const jsonLd = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
  expect(jsonLd).toBeDefined();
  return { html, product: JSON.parse(jsonLd!)['@graph'][0].mainEntity };
}

it('emits Product description and assigned category names alongside the published ZIP content', async () => {
  const { html, product } = await renderProduct({
    modelCode: 'NM-100',
    coverImage: '/images/meter.webp',
    metaDescription: '<p>Measures energy &amp; current.</p>',
    categoryIds: ['energy', 'wireless', 'deleted'],
  });
  expect(product).toEqual({
    '@type': 'Product', name: 'Meter', model: 'NM-100',
    brand: { '@type': 'Brand', name: 'Najhum' },
    image: 'https://www.najhumgroup.com/images/meter.webp',
    description: 'Measures energy & current.',
    category: ['Energy Monitoring', 'Wireless Sensors'],
    url: 'https://www.najhumgroup.com/products/meter',
  });
  expect(html).toContain('<h1>Published product ZIP content</h1>');
});

it('uses the catalogue description for older ZIPs and omits missing category data', async () => {
  const { product } = await renderProduct({ menuDescription: 'Meter for industrial installations.' });
  expect(product.description).toBe('Meter for industrial installations.');
  expect(product).not.toHaveProperty('category');
  expect(product).not.toHaveProperty('image');
});
