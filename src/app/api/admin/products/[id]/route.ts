import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/db/prisma';
import {requireAdmin,requireSameOrigin} from '@/lib/auth/require-admin';
import {handleApiError,apiErrors} from '@/lib/utils/api-error';
import {refreshProducts} from '@/lib/products/server';
import {cleanUnusedImportAssets} from '@/lib/solution-import/storage-cleanup';
import type {ImportedDocument} from '@/lib/solution-import/types';
type Context={params:Promise<{id:string}>};
export async function GET(req:NextRequest,{params}:Context){try{await requireAdmin(req);const product=await prisma.product.findUnique({where:{id:(await params).id}});if(!product)throw apiErrors.notFound();return NextResponse.json({product});}catch(error){return handleApiError(error);}}
export async function PUT(req:NextRequest){try{await requireAdmin(req);return NextResponse.json({error:'Use the HTML/ZIP product editor.'},{status:410});}catch(error){return handleApiError(error);}}
export async function DELETE(req:NextRequest,{params}:Context){try{await requireAdmin(req);requireSameOrigin(req);const {id}=await params;const removed=await prisma.$transaction(async tx=>{const product=await tx.product.findUniqueOrThrow({where:{id},include:{revisions:true}});const links=await tx.relatedProduct.findMany({where:{targetId:id},select:{source:{select:{id:true,slug:true}}}});await tx.product.delete({where:{id}});return {...product,dependents:links.map(link=>link.source)};});await cleanUnusedImportAssets(removed.revisions.map(r=>r.document as unknown as ImportedDocument)).catch(error=>console.error('Product cleanup failed',error));await refreshProducts({id,slugs:[removed.slug],dependents:removed.dependents});return new NextResponse(null,{status:204});}catch(error){return handleApiError(error);}}
export async function PATCH(req:NextRequest,{params}:Context){
 try{
  await requireAdmin(req);requireSameOrigin(req);
  const {isListed}=await req.json();
  if(typeof isListed!=='boolean')throw apiErrors.badRequest('Choose whether to list this product on the website.');
  const {id}=await params;
  const product=await prisma.$transaction(async tx=>{
   const existing=await tx.product.findUnique({where:{id}});
   if(!existing)throw apiErrors.notFound();
   if(isListed){
    if(existing.isDraft)throw apiErrors.badRequest('Publish the page before listing it on the website.');
    const live=existing.publishedRevisionId?await tx.productRevision.findFirst({where:{id:existing.publishedRevisionId,productId:id}}):null;
    if(!live)throw apiErrors.badRequest('Publish the draft in the editor first.');
   }
   return tx.product.update({where:{id},data:{isListed}});
  });
  await refreshProducts({id:product.id,slugs:[product.slug]});return NextResponse.json({product});
 }catch(error){return handleApiError(error);}
}
