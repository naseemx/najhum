import { getPublishedArticleOptions } from '@/lib/blog/server';
import { notFound } from 'next/navigation';
import ImportEditor from '@/components/admin/solution-import/ImportEditor';
import { getImportSession } from '@/lib/solution-import/server';
export const dynamic='force-dynamic';
export const metadata={title:'Edit HTML solution | Admin'};
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [session, articles] = await Promise.all([getImportSession(id), getPublishedArticleOptions()]);
  if (!session) notFound();
  return <ImportEditor initialSession={session} articles={articles} />;
}
