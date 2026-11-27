import {expect,it} from 'vitest';
import robots from './robots';
it('lets crawlers render published content while keeping private APIs blocked',()=>{
 const result=robots();
 expect(result.rules).toMatchObject({userAgent:'*',allow:['/','/api/published-content/'],disallow:expect.arrayContaining(['/api/','/admin'])});
});
