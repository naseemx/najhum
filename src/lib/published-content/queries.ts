import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {prisma} from '@/lib/db/prisma';
import type {ImportedDocument} from '@/lib/solution-import/types';
import {PUBLISHED_PAGE_TTL,publishedPageTag,type PublishedKind} from './constants';

const visible={isDraft:false,contentMode:'HTML',publishedRevisionId:{not:null}} as const;
const pointer={id:true,slug:true,publishedRevisionId:true,isListed:true} as const;
async function readProduct(slug:string){
 const product=await prisma.product.findFirst({where:{...visible,OR:[{slug},{id:slug}]},select:pointer});
 if(!product?.publishedRevisionId)return null;
 const revision=await prisma.productRevision.findFirst({where:{id:product.publishedRevisionId,productId:product.id},select:{document:true}});
 return revision?{id:product.id,slug:product.slug||product.id,isListed:product.isListed,noIndex:!product.isListed,revisionId:product.publishedRevisionId,document:revision.document as unknown as ImportedDocument}:null;
}
async function readSolution(slug:string){
 const solution=await prisma.solution.findFirst({where:{...visible,slug},select:pointer});
 if(!solution?.publishedRevisionId)return null;
 const revision=await prisma.solutionRevision.findFirst({where:{id:solution.publishedRevisionId,solutionId:solution.id},select:{document:true}});
 return revision?{id:solution.id,slug:solution.slug,isListed:solution.isListed,noIndex:!solution.isListed,revisionId:solution.publishedRevisionId,document:revision.document as unknown as ImportedDocument}:null;
}
async function readPortfolio(slug: string) {
 const project = await prisma.portfolioProject.findFirst({
  where: {...visible, slug},
  select: {id:true, slug:true, publishedRevisionId:true, noIndex:true},
 });
 if (!project?.publishedRevisionId) return null;
 const revision = await prisma.portfolioRevision.findFirst({
  where: {id:project.publishedRevisionId, projectId:project.id},
  select: {document:true},
 });
 return revision ? {
  id:project.id,
  slug:project.slug,
  isListed:true,
  noIndex:project.noIndex,
  revisionId:project.publishedRevisionId,
  document:revision.document as unknown as ImportedDocument,
 } : null;
}

const readers = {products:readProduct, solutions:readSolution, portfolio:readPortfolio};

// Each address has its own tag. Metadata and rendering share the same read.
export const getPublishedPage = cache(async (kind: PublishedKind, slug: string) => {
 if (slug.length > 100) return null;
 return unstable_cache(readers[kind], ['public-document-v4', kind], {
  tags:[publishedPageTag(kind, slug)],
  revalidate:PUBLISHED_PAGE_TTL,
 })(slug);
});
