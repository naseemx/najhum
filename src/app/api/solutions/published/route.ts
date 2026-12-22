import { formatPublicCopy } from '@/lib/public-copy';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

import { unstable_cache } from 'next/cache';
import { SOLUTION_CONTENT_TAG } from '@/lib/published-content/constants';

export const dynamic = 'force-static';
export const revalidate = 21600;

const getPublishedSolutions = unstable_cache(async () => {
    const solutions = await prisma.solution.findMany({
      where: { isListed: true, isDraft: false, contentMode: 'HTML', publishedRevisionId: { not: null } },
      select: {
        title: true,
        classification: true,
        slug: true,
        metaDescription: true,
        menuDescription: true,
        menuIcon: true,
      },
      orderBy: { title: 'asc' },
    });
    return formatPublicCopy(solutions);
}, ['public-solutions-menu'], {tags:[SOLUTION_CONTENT_TAG], revalidate:21600});

/**
 * GET /api/solutions/published
 *
 * Returns all published solutions (for public navigation)
 */
export async function GET() {
  try {
    const solutions = await getPublishedSolutions();

    return NextResponse.json({ solutions: solutions }, { status: 200 });
  } catch (error) {
    console.error('[API] Error fetching published solutions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch solutions' },
      { status: 500 }
    );
  }
}
