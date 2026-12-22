export const PRODUCT_CONTENT_TAG = 'published-products-v1';
export const SOLUTION_CONTENT_TAG = 'published-solutions-v1';
export const PRODUCT_TAXONOMY_TAG = 'published-product-taxonomy';
export const BLOG_LIST_TAG = 'public-blog-list';
export const PORTFOLIO_LIST_TAG = 'public-portfolio-list';
export const PUBLISHED_PAGE_TTL = 86400;
export type PublishedKind = 'products' | 'solutions' | 'portfolio';

export function publishedPageTag(kind: PublishedKind, slug: string) {
 return `published-page:${kind}:${slug}`;
}

export function relatedProductsTag(sourceId: string) {
 return `related-products:${sourceId}`;
}
export function publishedAssetBase(kind:PublishedKind,slug:string,revision:string){
 return `/api/published-content/${kind}/${encodeURIComponent(slug)}/${encodeURIComponent(revision)}`;
}
