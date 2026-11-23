import {beforeEach,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({path:vi.fn(),tag:vi.fn()}));
vi.mock('next/cache',()=>({revalidatePath:mocks.path,revalidateTag:mocks.tag,unstable_cache:(fn:unknown)=>fn}));
vi.mock('@/lib/db/prisma',()=>({prisma:{}}));
vi.mock('@/lib/db/queries/solutions',()=>({getSolutionById:vi.fn()}));
import {refreshProducts} from '@/lib/products/server';
import {revalidateSolutions} from '@/lib/utils/revalidate-solutions';
beforeEach(()=>vi.clearAllMocks());
it('refreshes the product addresses and only the pages that reference it as a related product',async()=>{
 await refreshProducts({id:'meter-id',slugs:['old-slug','new-slug'],dependents:[{id:'other-id',slug:'related-meter'}]});
 expect(mocks.tag).toHaveBeenCalledWith('published-page:products:meter-id',{expire:0});
 expect(mocks.tag).toHaveBeenCalledWith('related-products:other-id',{expire:0});
 expect(mocks.path).toHaveBeenCalledWith('/products/related-meter');
 expect(mocks.path).toHaveBeenCalledWith('/products/old-slug');
 expect(mocks.path).toHaveBeenCalledWith('/products/new-slug');
 expect(mocks.path).not.toHaveBeenCalledWith('/products/[slug]','page');
});
it('expires the changed solution without refreshing the root layout',()=>{
 revalidateSolutions('cold-storage');
 expect(mocks.tag).toHaveBeenCalledWith('published-solutions-v1',{expire:0});
 expect(mocks.tag).toHaveBeenCalledWith('published-page:solutions:cold-storage',{expire:0});
 expect(mocks.path).toHaveBeenCalledWith('/solutions/cold-storage');
 expect(mocks.path).not.toHaveBeenCalledWith('/','layout');
});
