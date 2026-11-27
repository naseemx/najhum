import {cache} from 'react';
import {permanentRedirect} from 'next/navigation';
import {prisma} from '@/lib/db/prisma';
import {getPublishedPage} from './queries';
import type {PublishedKind} from './constants';

// Only published documents can resolve historical addresses. Existing canonical
// addresses win if another record later reuses a historical slug.
const historicalSlug = cache(async (kind: PublishedKind, slug: string) => {
 const query = {where:{isDraft:false,contentMode:'HTML',publishedRevisionId:{not:null},slugHistory:{has:slug}},select:{slug:true},orderBy:{updatedAt:'desc' as const}};
 if (kind === 'products') return (await prisma.product.findFirst(query))?.slug;
 if (kind === 'solutions') return (await prisma.solution.findFirst(query))?.slug;
 return (await prisma.portfolioProject.findFirst(query))?.slug;
});
export async function getPublishedPageForNavigation(kind: PublishedKind, slug: string) {
 const result = await getPublishedPage(kind, slug);
 if (result && result.slug !== slug) permanentRedirect(`/${kind}/${result.slug}`);
 if (!result && slug.length <= 100) {
  const target = await historicalSlug(kind, slug);
  if (target && target !== slug) permanentRedirect(`/${kind}/${target}`);
 }
 return result;
}
