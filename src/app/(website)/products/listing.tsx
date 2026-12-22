import { connection } from 'next/server';
import { getProductsDescription, getSeoSettings, managedPageMetadata } from '@/lib/site-seo/server';
import { pageSchema } from '@/lib/seo';
import {pageSeo} from '@/content/page-seo';
import StructuredData from '@/components/seo/StructuredData';
import ProductCatalog from '@/components/products/catalog/ProductCatalog';
import {getCatalogProducts,getTaxonomy} from '@/lib/products/catalog';
export async function generateMetadata() { return managedPageMetadata(pageSeo.products); }
export default async function ProductsPage({searchParams}:{searchParams:Promise<{q?:string;cat?:string;filters?:string}>}){
  const params = await searchParams;
  const data = await Promise.all([
    getCatalogProducts(), getTaxonomy(true), getSeoSettings(),
  ]).catch(error => {
    console.error('Product catalogue unavailable', error);
    return null;
  });

  if (!data) {
    // A transient outage should never become the cached catalogue.
    await connection();
    return <main className="min-h-screen pt-36 px-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-semibold">Products</h1>
      <p role="status" className="mt-6">The product catalogue is temporarily unavailable. Please contact our team or try again shortly.</p>
    </main>;
  }

  const [products, taxonomy, settings] = data;
  const description = getProductsDescription(settings) ?? pageSeo.products.description;
  return <>
    <StructuredData data={pageSchema({ ...pageSeo.products, description })} />
    <ProductCatalog products={products} taxonomy={taxonomy}
      initialQuery={typeof params.q === 'string' ? params.q.slice(0, 120) : ''}
      initialCategory={typeof params.cat === 'string' ? params.cat : ''}
      initialOptions={typeof params.filters === 'string' ? params.filters.split(',').filter(Boolean) : []} />
  </>;
}
