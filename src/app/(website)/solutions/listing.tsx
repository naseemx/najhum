import { connection } from 'next/server';
import { managedPageMetadata } from '@/lib/site-seo/server';
import { pageSchema } from "@/lib/seo";
import { pageSeo } from "@/content/page-seo";
import { pageSections } from "@/content/page-sections";
import StructuredData from "@/components/seo/StructuredData";
import { formatPublicCopy } from '@/lib/public-copy';
import { prisma } from '@/lib/db/prisma';
import SolutionsCatalog from '@/components/sections/solutions/SolutionsCatalog';
import { unstable_cache } from 'next/cache';
import { SOLUTION_CONTENT_TAG } from '@/lib/published-content/constants';

const getSolutions = unstable_cache(() => prisma.solution.findMany({ where: { isListed: true, isDraft: false, contentMode: 'HTML', publishedRevisionId: { not: null } }, select: { id: true, slug: true, title: true, metaDescription: true, coverImage: true, platforms: true, classification: true }, orderBy: { title: 'asc' } }), ['public-solution-list'], { tags: [SOLUTION_CONTENT_TAG], revalidate: 21600 });

export async function generateMetadata() { return managedPageMetadata(pageSeo.solutions); }

export default async function SolutionsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  let solutions: Awaited<ReturnType<typeof getSolutions>> = [];
  let unavailable = false;
  try { solutions = await getSolutions(); } catch { await connection(); unavailable = true; }
  return <><StructuredData data={pageSchema(pageSeo.solutions, pageSections.solutions)} /><div id="solutions-catalog" aria-label="Connected monitoring solutions" className="min-h-screen bg-zinc-50 pt-28 pb-16 sm:pt-36 sm:pb-20"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><header className="max-w-3xl mb-8 sm:mb-12"><p className="text-xs font-bold tracking-[.2em] uppercase text-primary mb-4">CONNECTED SOLUTIONS</p><h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-zinc-900 mb-5">Find your solution.</h1><p className="text-base sm:text-lg leading-relaxed text-zinc-500">Explore the applications, devices, and intelligence that bring your operations together.</p></header>{unavailable ? <p role="alert" className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Solutions are temporarily unavailable. Please try again shortly.</p> : <SolutionsCatalog solutions={formatPublicCopy(solutions)} initialQuery={typeof params.q === 'string' ? params.q : ''}/>}</div></div></>;
}
