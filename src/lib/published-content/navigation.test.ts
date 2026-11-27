import {beforeEach,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({page:vi.fn(),find:vi.fn(),redirect:vi.fn((path:string)=>{throw new Error(`REDIRECT:${path}`);})}));
vi.mock('./queries',()=>({getPublishedPage:m.page}));
vi.mock('next/navigation',()=>({permanentRedirect:m.redirect}));
vi.mock('@/lib/db/prisma',()=>({prisma:{product:{findFirst:m.find},solution:{findFirst:m.find},portfolioProject:{findFirst:m.find}}}));
import {getPublishedPageForNavigation} from './navigation';
beforeEach(()=>{vi.clearAllMocks();m.page.mockResolvedValue(null);m.find.mockResolvedValue(null);});
it('serves the canonical document without a history lookup',async()=>{
 m.page.mockResolvedValue({slug:'meter',document:{html:'unchanged'}});
 expect(await getPublishedPageForNavigation('products','meter')).toMatchObject({slug:'meter'});
 expect(m.find).not.toHaveBeenCalled();
});
it.each(['products','solutions','portfolio'] as const)('redirects historical %s addresses only for published records',async kind=>{
 m.find.mockResolvedValue({slug:'current'});
 await expect(getPublishedPageForNavigation(kind,'previous')).rejects.toThrow('REDIRECT:/'+kind+'/current');
 expect(m.find).toHaveBeenCalledWith(expect.objectContaining({where:{isDraft:false,contentMode:'HTML',publishedRevisionId:{not:null},slugHistory:{has:'previous'}}}));
});
it('redirects product ID aliases to the canonical slug',async()=>{
 m.page.mockResolvedValue({slug:'meter'});
 await expect(getPublishedPageForNavigation('products','product-id')).rejects.toThrow('REDIRECT:/products/meter');
});
it('keeps missing or unpublished addresses missing',async()=>{
 expect(await getPublishedPageForNavigation('solutions','missing')).toBeNull();
 expect(m.redirect).not.toHaveBeenCalled();
});
it('lets a reused canonical address take precedence over history',async()=>{
 m.page.mockResolvedValue({slug:'previous'});
 expect(await getPublishedPageForNavigation('solutions','previous')).toMatchObject({slug:'previous'});
 expect(m.find).not.toHaveBeenCalled();
});
