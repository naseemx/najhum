import {beforeEach,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({product:vi.fn(),solution:vi.fn(),productRevision:vi.fn(),solutionRevision:vi.fn(),portfolio:vi.fn(),portfolioRevision:vi.fn(),wrappers:[] as {key:string[];tags:string[]}[]}));
vi.mock('@/lib/db/prisma',()=>({prisma:{portfolioProject:{findFirst:mocks.portfolio},portfolioRevision:{findFirst:mocks.portfolioRevision},product:{findFirst:mocks.product},solution:{findFirst:mocks.solution},productRevision:{findFirst:mocks.productRevision},solutionRevision:{findFirst:mocks.solutionRevision}}}));
vi.mock('next/cache',()=>({unstable_cache:(fn:unknown,key:string[],options:{tags:string[]})=>{mocks.wrappers.push({key,tags:options.tags});return fn;}}));
import {getPublishedPage} from './queries';
beforeEach(()=>vi.clearAllMocks());
it('uses different invalidation tags for individual addresses',async()=>{
 mocks.product.mockResolvedValue(null);
 mocks.solution.mockResolvedValue(null);
 await getPublishedPage('products','meter');
 await getPublishedPage('solutions','cold');
 expect(mocks.wrappers.map(wrapper=>wrapper.tags)).toEqual([
  ['published-page:products:meter'], ['published-page:solutions:cold'],
 ]);
});
it('only reads the published product revision and excludes private columns from the pointer query',async()=>{
 mocks.product.mockResolvedValue({id:'p',slug:'meter',publishedRevisionId:'live'});mocks.productRevision.mockResolvedValue({document:{html:'published'}});
 expect(await getPublishedPage('products','meter')).toMatchObject({revisionId:'live',document:{html:'published'}});
 expect(mocks.product).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({isDraft:false,contentMode:'HTML',publishedRevisionId:{not:null}}),select:{id:true,slug:true,publishedRevisionId:true,isListed:true}}));
 expect(mocks.productRevision).toHaveBeenCalledWith({where:{id:'live',productId:'p'},select:{document:true}});
});
it('does not look up any revision for a unpublished, draft or deleted page',async()=>{
 mocks.solution.mockResolvedValue(null);expect(await getPublishedPage('solutions','private')).toBeNull();expect(mocks.solutionRevision).not.toHaveBeenCalled();
});
it('does not expose an orphaned revision',async()=>{
 mocks.solution.mockResolvedValue({id:'s',slug:'cold',publishedRevisionId:'deleted'});mocks.solutionRevision.mockResolvedValue(null);expect(await getPublishedPage('solutions','cold')).toBeNull();
});

it.each(['products','solutions'] as const)('keeps a published unlisted %s page accessible by direct link',async kind=>{
 const pointer=kind==='products'?mocks.product:mocks.solution,revision=kind==='products'?mocks.productRevision:mocks.solutionRevision;
 pointer.mockResolvedValue({id:'unlisted',slug:'share-only',publishedRevisionId:'live',isListed:false});revision.mockResolvedValue({document:{html:'shareable'}});
 expect(await getPublishedPage(kind,'share-only')).toMatchObject({isListed:false,revisionId:'live',document:{html:'shareable'}});
 expect(pointer.mock.calls[0][0].where).not.toHaveProperty('isListed');
});

it('preserves portfolio indexing preferences alongside the published document',async()=>{
 mocks.portfolio.mockResolvedValue({id:'project',slug:'campus',publishedRevisionId:'live',noIndex:true});
 mocks.portfolioRevision.mockResolvedValue({document:{html:'existing copy'}});
 expect(await getPublishedPage('portfolio','campus')).toMatchObject({noIndex:true,document:{html:'existing copy'}});
});
