import {expect,it} from 'vitest';
import {publishedSlugHistory} from './slug-history';
it('only records previously published addresses',()=>{
 expect(publishedSlugHistory({slug:'draft'},'live')).toEqual([]);
 expect(publishedSlugHistory({slug:'old',publishedRevisionId:'live'},'new')).toEqual(['old']);
});
it('retains history across renames and removes the current address on restoration',()=>{
 expect(publishedSlugHistory({slug:'second',slugHistory:['first'],publishedRevisionId:'live'},'third')).toEqual(['first','second']);
 expect(publishedSlugHistory({slug:'second',slugHistory:['first'],publishedRevisionId:'live'},'first')).toEqual(['second']);
});
