import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const db = vi.hoisted(() => ({ solutions: vi.fn(), products: vi.fn(), blogs: vi.fn(), projects:vi.fn() }));
vi.mock('@/lib/db/prisma', () => ({ prisma: { solution: { findMany: db.solutions }, product: { findMany: db.products }, blogPost: { findMany: db.blogs }, portfolioProject:{findMany:db.projects} } }));
vi.mock('@/config/public-sections', () => ({ publicSections: { blogs: true, portfolio: true, industrySolutions: true }, isPublicSectionVisible: () => true }));
import { publicSections } from '@/config/public-sections';
import { GET } from './route';
beforeEach(() => { vi.resetAllMocks(); db.solutions.mockResolvedValue([]); db.products.mockResolvedValue([]); db.blogs.mockResolvedValue([]); db.projects.mockResolvedValue([]); });
describe('universal blog search', () => {
 it('searches published article body, author, category and tags without returning the full content', async () => {
  db.blogs.mockResolvedValue([{ title:'Connected infrastructure', slug:'connected-infrastructure', excerpt:'A practical guide.', category:'Operations', author:'Editorial team', tags:['vibration'], content:'<h2>Commissioning</h2><p>Sensor maintenance workflows.</p>' }]);
  const response = await GET(new NextRequest('https://example.test/api/search?q=commissioning%20vibration&category=Blogs'));
  const result = await response.json();
  expect(db.blogs).toHaveBeenCalledWith(expect.objectContaining({ where: { isDraft:false, publishedAt:{not:null} } }));
  expect(result.results).toEqual([{title:'Connected infrastructure',href:'/blogs/connected-infrastructure',description:'A practical guide.',category:'Blogs'}]);
  expect(JSON.stringify(result)).not.toContain('Sensor maintenance');
  expect(result.partial).toBe(false);
 });
 it('includes the blog landing page in quick links even when the blog database is unavailable', async () => {
  db.blogs.mockRejectedValue(new Error('Database unavailable'));
  const response = await GET(new NextRequest('https://example.test/api/search?q=blogs'));
  const result = await response.json();
  expect(result.results).toContainEqual(expect.objectContaining({title:'Blogs',href:'/blogs'}));
  expect(result.partial).toBe(true);
 });
 it('excludes draft and undated records at the database boundary', async () => {
  await GET(new NextRequest('https://example.test/api/search?q=irrigation'));
  expect(db.blogs.mock.calls[0][0].where).toEqual({isDraft:false,publishedAt:{not:null}});
 });
});

it('returns published project stories and searches client names and challenges',async()=>{
 db.projects.mockResolvedValue([{title:'Connected campus',slug:'connected-campus',summary:'A project story',clientName:'Approved client',industry:'Facilities',platforms:['iotrics'],challenge:'Water leak response',solution:'Connected sensors',results:'Earlier investigation'}]);
 const response=await GET(new NextRequest('https://example.test/api/search?q=water%20client&category=Portfolio'));
 expect((await response.json()).results).toEqual([{title:'Connected campus',href:'/portfolio/connected-campus',description:'A project story',category:'Portfolio'}]);
 expect(db.projects).toHaveBeenCalledWith(expect.objectContaining({where:{isDraft:false,publishedAt:{not:null}}}));
});

it.each(['blogs', 'portfolio'] as const)('excludes hidden %s entries', async section => {
 const previous = publicSections[section];
 try {
  publicSections[section] = false;
  db.blogs.mockResolvedValue([{ title: 'Monitoring', slug: 'monitoring', excerpt: 'Article', tags: [], content: '' }]);
  db.projects.mockResolvedValue([{ title: 'Monitoring', slug: 'monitoring', summary: 'Project', platforms: [] }]);
  const response = await GET(new NextRequest('https://example.test/api/search?q=monitoring'));
  const { results } = await response.json();
  expect(results.map((item: {href: string}) => item.href)).not.toContain('/' + section + '/monitoring');
 } finally {
  publicSections[section] = previous;
 }
});
