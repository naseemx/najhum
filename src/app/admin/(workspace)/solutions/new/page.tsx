import { getPublishedArticleOptions } from '@/lib/blog/server';
import ImportEditor from '@/components/admin/solution-import/ImportEditor';
export const metadata={title:'Import solution | Admin'};
export default async function NewSolutionPage() {
  const articles = await getPublishedArticleOptions();
  return <ImportEditor articles={articles} />;
}
