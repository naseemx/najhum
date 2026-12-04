import { withSiteSeo } from '@/lib/site-seo/server';
import Link from '@/components/ui/SiteLink';
import { ArrowUpRight } from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { getPortfolioSettings, publishedProjects } from '@/lib/portfolio/server';
import { projectSchema, settingsSchema, platformLabels } from '@/lib/portfolio/schema';
import { ProjectCard } from '@/components/portfolio/PortfolioView';
import { buildMetadata, listingSeo } from '@/lib/seo';
import '@/components/portfolio/portfolio.css';
import type { Prisma } from '@prisma/client';
import { unstable_cache } from 'next/cache';
import { PORTFOLIO_LIST_TAG, PUBLISHED_PAGE_TTL } from '@/lib/published-content/constants';

const listCache = { tags: [PORTFOLIO_LIST_TAG], revalidate: PUBLISHED_PAGE_TTL };
const getListingSettings = unstable_cache(getPortfolioSettings, ['public-portfolio-settings'], listCache);
const fields = {
 slug: true, title: true, coverImage: true, coverAlt: true, platforms: true,
 clientName: true, industry: true, summary: true,
} as const;
const cardSchema = projectSchema.pick(fields);

function queryProjects(where: Prisma.PortfolioProjectWhereInput, page: number) {
 return prisma.portfolioProject.findMany({
  where, select: fields, orderBy: [{ featured: 'desc' }, { order: 'asc' }, { publishedAt: 'desc' }], skip: (page - 1) * 9, take: 9,
 });
}
const getUnfilteredProjects = unstable_cache((page: number) => queryProjects(publishedProjects, page), ['public-portfolio-cards'], listCache);
const getUnfilteredCount = unstable_cache(() => prisma.portfolioProject.count({ where: publishedProjects }), ['public-portfolio-count'], listCache);
const getFacets = unstable_cache(() => prisma.portfolioProject.findMany({
 where: publishedProjects, select: { platforms: true, industry: true },
}), ['public-portfolio-facets'], listCache);

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; platform?: string; industry?: string; page?: string }> }) {
 const params = await searchParams;
 const listing = listingSeo('/portfolio', params, !!(params.q?.trim() || params.platform || params.industry));
 let settings = settingsSchema.parse({});
 try { settings = await getListingSettings(); } catch {}
 return withSiteSeo(buildMetadata({
  title: settings.seoTitle, description: settings.seoDescription, ...listing,
  image: settings.ogImage, noIndex: settings.noIndex || listing.noIndex,
 }), listing.path);
}
export default async function PortfolioPage({searchParams}:{searchParams:Promise<{q?:string;platform?:string;industry?:string;page?:string}>}){
 const params=await searchParams,q=(params.q||'').slice(0,120),platform=Object.hasOwn(platformLabels,params.platform||'')?params.platform!:'',industry=(params.industry||'').slice(0,100),page=Math.max(1,Math.min(10000,Number.parseInt(params.page||'1')||1));
 let settings=settingsSchema.parse({}),projects:ReturnType<typeof cardSchema.parse>[]=[],total=0,industries:string[]=[],counts:Record<string,number>={},unavailable=false;
 try {
  const [savedSettings, all] = await Promise.all([getListingSettings(), getFacets()]);
  settings = savedSettings;
  counts = {
   all: all.length,
   ...Object.fromEntries(Object.keys(platformLabels).map(key => [key, all.filter(project => project.platforms.includes(key)).length])),
  };
  industries = [...new Set(all.map(project => project.industry).filter(Boolean))].sort();

  const where: Prisma.PortfolioProjectWhereInput = {
   ...publishedProjects,
   ...(platform ? { platforms: { has: platform } } : {}),
   ...(industry ? { industry } : {}),
   ...(q ? { OR: [
    { title: { contains: q, mode: 'insensitive' } },
    { summary: { contains: q, mode: 'insensitive' } },
    { clientName: { contains: q, mode: 'insensitive' } },
   ] } : {}),
  };
  const unfiltered = !q && !platform && !industry;
  const [records, count] = await Promise.all([
   unfiltered && page <= 10 ? getUnfilteredProjects(page) : queryProjects(where, page),
   unfiltered ? getUnfilteredCount() : prisma.portfolioProject.count({ where }),
  ]);
  projects = records.map(project => cardSchema.parse(project));
  total = count;
 } catch {
  unavailable = true;
 }
 function url(p:number,key=platform){const query=new URLSearchParams();if(q)query.set('q',q);if(key)query.set('platform',key);if(industry)query.set('industry',industry);if(p>1)query.set('page',String(p));return `/portfolio${query.size?'?'+query:''}`;}
 return <div className="pf"><div className="pf-wrap"><header className="pf-list-head"><p className="pf-eyebrow">Portfolio / Our work</p><h1>{settings.heading}</h1><p className="pf-summary">{settings.introduction}</p><Link className="pf-link" href="/contact#contact-form">Discuss your project <ArrowUpRight size={17}/></Link></header><nav aria-label="Filter projects by platform" className="pf-filters"><Link href={url(1,'')} aria-current={!platform?'page':undefined}>All projects {counts.all!==undefined&&`(${counts.all})`}</Link>{Object.entries(platformLabels).map(([key,label])=><Link key={key} href={url(1,key)} aria-current={platform===key?'page':undefined}>{label} {counts[key]!==undefined&&`(${counts[key]})`}</Link>)}</nav><form action="/portfolio" className="pf-search">{platform&&<input type="hidden" name="platform" value={platform}/>}<input aria-label="Search projects" name="q" defaultValue={q} placeholder="Search projects or clients…"/><select aria-label="Filter by industry" name="industry" defaultValue={industry}><option value="">All industries</option>{industries.map(value=><option key={value}>{value}</option>)}</select><button className="pf-button" type="submit">Search</button></form>{unavailable?<p role="status" className="pf-empty">Projects are temporarily unavailable. Please try again later.</p>:projects.length?<><div className="pf-grid">{projects.map(project=><ProjectCard key={project.slug} project={project}/>)}</div><nav className="pf-pages" aria-label="Project pages">{page>1&&<Link href={url(page-1)}>Previous</Link>}<span>Page {page} of {Math.max(1,Math.ceil(total/9))}</span>{page*9<total&&<Link href={url(page+1)}>Next</Link>}</nav></>:<div className="pf-empty"><h2>{q||platform||industry?'No matching projects.':'Our project stories are coming soon.'}</h2><p>{q||platform||industry?'Try another filter or explore all projects.':'Talk to our team about a deployment for your organisation.'}</p>{(q||platform||industry)&&<Link className="pf-link" href="/portfolio">Clear filters</Link>}</div>}<section className="pf-cta"><h2>Let’s build your next project.</h2><Link className="pf-button" href="/contact#contact-form">Talk to our team <ArrowUpRight size={17}/></Link></section></div></div>;
}
