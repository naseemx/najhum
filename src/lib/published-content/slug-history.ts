/** Keep previous published addresses, without reserving or changing any content. */
export function publishedSlugHistory(record: {slug?: string | null; slugHistory?: string[]; publishedRevisionId?: string | null}, nextSlug: string) {
 return [...new Set([...(record.slugHistory || []), ...(record.publishedRevisionId && record.slug && record.slug !== nextSlug ? [record.slug] : [])])].filter(slug => slug !== nextSlug);
}
