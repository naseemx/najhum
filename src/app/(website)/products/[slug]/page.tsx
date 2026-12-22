import { withSiteSeo } from '@/lib/site-seo/server';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {getPublishedPageForNavigation} from '@/lib/published-content/navigation';
import PublishedHtml from '@/components/solutions/published/PublishedHtml';
import {buildMetadata,pageSchema,absoluteSiteUrl,plainSeoText} from '@/lib/seo';
import StructuredData from '@/components/seo/StructuredData';
import ImportedProduct from '@/components/products/ImportedProduct';
import {getRelatedCatalogProducts,getProductCardCategories} from '@/lib/products/catalog';
export const revalidate=86400;
export async function generateStaticParams(){return [];}
type Props={params:Promise<{slug:string}>};
const get=(slug:string)=>getPublishedPageForNavigation('products',slug);
export async function generateMetadata({params}:Props):Promise<Metadata>{const result=await get((await params).slug);if(!result)return {title:'Product not found',robots:{index:false,follow:false}};const m=result.document.metadata;const base=buildMetadata({title:m.seoTitle,description:m.metaDescription,path:`/products/${m.slug}`,image:m.socialImage||m.coverImage});return withSiteSeo({...base,...(!result.isListed?{robots:{index:false,follow:true}}:{}),title:{absolute:m.seoTitle},openGraph:{...base.openGraph,title:m.seoTitle,images:m.socialImage?[{url:absoluteSiteUrl(m.socialImage),width:1200,height:630,alt:m.socialImageAlt||m.title}]:base.openGraph?.images},twitter:{...base.twitter,title:m.seoTitle}}, `/products/${result.slug}`);}
export default async function ProductPage({ params }: Props) {
  const result = await get((await params).slug);
  if (!result) notFound();

  const page = result.document;
  const m = page.metadata;
  const [related, categories] = await Promise.all([
    getRelatedCatalogProducts(result.id),
    getProductCardCategories(),
  ]);
  const categoryIds = new Set(m.categoryIds);
  const categoryNames = categories
    .filter(category => categoryIds.has(category.id))
    .map(category => category.name);
  const description = plainSeoText(m.metaDescription || '') || plainSeoText(m.menuDescription || '');
  const product = {
    '@type': 'Product',
    name: m.title,
    brand: { '@type': 'Brand', name: 'Najhum' },
    ...(m.modelCode ? { model: m.modelCode } : {}),
    ...(m.coverImage ? { image: absoluteSiteUrl(m.coverImage) } : {}),
    ...(description ? { description } : {}),
    ...(categoryNames.length ? { category: categoryNames } : {}),
  };

  return <>
    <StructuredData data={pageSchema({ title: m.seoTitle, description: m.metaDescription, path: `/products/${m.slug}` }, [], product)} />
    <main className="min-h-screen pt-20">
      <ImportedProduct metadata={{ title: m.title, brochureUrl: m.brochureUrl }} related={related} categories={categories}>
        <PublishedHtml kind="products" slug={result.slug} revisionId={result.revisionId} document={page} />
      </ImportedProduct>
    </main>
  </>;
}
