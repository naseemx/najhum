import { revalidatePath,revalidateTag } from 'next/cache';
import {SOLUTION_CONTENT_TAG,publishedPageTag} from '@/lib/published-content/constants';
import { getSolutionById } from '@/lib/db/queries/solutions';

export function revalidateSolutions(...slugs: (string | undefined)[]) {
  revalidateTag(SOLUTION_CONTENT_TAG,{expire:0});
  for (const slug of new Set(slugs)) {
    if (!slug) continue;
    revalidateTag(publishedPageTag('solutions', slug), {expire:0});
    revalidatePath(`/solutions/${slug}`);
  }
  revalidatePath('/admin/solutions');
  revalidatePath('/solutions');
  revalidatePath('/api/solutions/published');
  for (const platform of ['iotrics', 'evoltics', 'cropifai']) revalidatePath(`/platforms/${platform}`);
  revalidatePath('/sitemap.xml');
}

export async function revalidateSolutionById(id: string) {
  const solution = await getSolutionById(id);
  revalidateSolutions(solution?.slug);
}
