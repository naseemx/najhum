import {preparePublishedCss} from '@/lib/published-content/assets';
import {getPublishedAssets} from '@/lib/published-content/queries';
import type {PublishedKind} from '@/lib/published-content/constants';

type Context={params:Promise<{kind:string;slug:string;revision:string;file:string}>};
/** Generated, versioned assets for published documents only; draft previews never use this route. */
export async function GET(_request:Request,{params}:Context){
 const {kind,slug,revision,file}=await params;
 const script=/^script-(0|[1-9]\d*)\.js$/.exec(file);
 if(!['products','solutions','portfolio'].includes(kind)||(file!=='page.css'&&!script))return missing();
 const assets=await getPublishedAssets(kind as PublishedKind,slug,revision);
 if(!assets)return missing();
 const source=script ? assets.scripts?.[Number(script[1])] : assets.css;
 const body=typeof source==='string' && !script ? preparePublishedCss(source,kind as PublishedKind,assets.slug) : source;
 if(typeof source!=='string')return missing();
 // Each publication has a new revision URL. Keep the shared cache short for withdrawals.
 return new Response(body,{headers:{'Content-Type':file==='page.css'?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=31536000, immutable, s-maxage=300','X-Content-Type-Options':'nosniff'}});
}
function missing(){return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});}
