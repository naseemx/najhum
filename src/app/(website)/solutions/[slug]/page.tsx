import Link from 'next/link';
import { getSelectedArticles } from '@/lib/blog/server';
import { withSiteSeo } from '@/lib/site-seo/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {getPublishedPageForNavigation} from '@/lib/published-content/navigation';
import { absoluteSiteUrl, buildMetadata, pageSchema } from '@/lib/seo';
import StructuredData from '@/components/seo/StructuredData';
import PublishedHtml from '@/components/solutions/published/PublishedHtml';
export const revalidate=3600;
export async function generateStaticParams(){return [];}
const published=(slug:string)=>getPublishedPageForNavigation('solutions',slug);
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const result=await published((await params).slug);if(!result)return {title:'Solution not found',robots:{index:false,follow:false}};
 const m=result.document.metadata,path=`/solutions/${result.slug}`;
 const base=buildMetadata({title:m.seoTitle,description:m.metaDescription,path,image:m.socialImage||m.coverImage});
 // The CMS SEO title is exact; do not append Najhum a second time.
 return withSiteSeo({...base,...(!result.isListed?{robots:{index:false,follow:true}}:{}),title:{absolute:m.seoTitle},openGraph:{...base.openGraph,title:m.seoTitle,images:m.socialImage?[{url:absoluteSiteUrl(m.socialImage),width:1200,height:630,alt:m.socialImageAlt||m.title}]:base.openGraph?.images},twitter:{...base.twitter,title:m.seoTitle}}, path);
}
export default async function SolutionPage({params}:{params:Promise<{slug:string}>}){
 const result=await published((await params).slug);if(!result)notFound();
 const m=result.document.metadata;
 const articles = await getSelectedArticles(m.relatedArticleIds);
 return <>
  <StructuredData data={pageSchema({title:m.seoTitle,description:m.metaDescription,path:`/solutions/${m.slug}`},[],{'@type':'Service',name:m.title,provider:{'@type':'Organization',name:'Najhum Technologies LLC'}})} />
  <main className="solution-page min-h-screen pt-20">
   <PublishedHtml kind="solutions" slug={result.slug} revisionId={result.revisionId} document={result.document} />
   {articles.length > 0 && <section aria-labelledby="solution-related-heading" className="mx-auto max-w-5xl border-t border-slate-200 px-6 py-10 sm:px-10">
    <h2 id="solution-related-heading" className="mb-4 text-xl font-semibold">Related articles</h2>
    <ul className="list-disc space-y-2 pl-5">
     {articles.map(article => <li key={article.id}>
      <Link className="text-primary underline underline-offset-4" href={`/blogs/${article.slug}`} prefetch={false}>{article.title}</Link>
     </li>)}
    </ul>
   </section>}
  </main>
 </>;
}
