import { prisma } from '@/lib/db/prisma';
import type { ImportedDocument } from './types';

/** Only delete owned solution uploads which no retained page or catalogue entry uses. */
export async function cleanUnusedImportAssets(obsolete: ImportedDocument[]) {
 if (!obsolete.length) return;
 const candidates = new Map<string, string>();
 const r2Base = process.env.R2_PUBLIC_URL?.replace(/\/$/, '');
 const addUrl = (url: string) => {
  if (r2Base && url.startsWith(`${r2Base}/`)) {
   const key = url.slice(r2Base.length + 1);
   if (/^((?:solutions|portfolio|products)\/imports\/|(?:solution-media|product-documents)\/)/.test(key)) candidates.set(url, key);
  } else {
   try { const parsed = new URL(url); if (/^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(parsed.hostname) && /^\/((?:solutions|portfolio|products)\/imports\/|(?:solution-media|product-documents)\/)/.test(parsed.pathname)) candidates.set(url, url); } catch {}
  }
 };
 for (const doc of obsolete) {
  for (const asset of doc.assets || []) addUrl(asset.url);
  for (const url of [doc.metadata.coverImage, doc.metadata.socialImage, doc.metadata.menuIcon,doc.metadata.brochureUrl]) if (url) addUrl(url);
 }
 if (!candidates.size) return;
 // Check the same retained content in Postgres and transfer only matched URLs.
 // Look for embedded references in HTML, CSS and scripts as well as asset metadata.
 const referenced = await prisma.$queryRaw<{ url: string }[]>`
  WITH candidates AS (
   SELECT url, substr(to_jsonb(url)::text, 2, length(to_jsonb(url)::text) - 2) AS needle
   FROM jsonb_array_elements_text(${JSON.stringify([...candidates.keys()])}::jsonb) AS candidate(url)
  ),
  retained AS MATERIALIZED (
   SELECT "document"::text AS payload FROM "public"."SolutionRevision"
   UNION ALL SELECT "document"::text FROM "public"."PortfolioRevision"
   UNION ALL SELECT "document"::text FROM "public"."ProductRevision"
   UNION ALL SELECT jsonb_build_array("coverImage", "ogImage", "clientLogo", "gallery", "caseStudy")::text FROM "public"."PortfolioProject"
   UNION ALL SELECT jsonb_build_array("coverImage", "socialImage", "menuIcon")::text FROM "public"."Solution"
   UNION ALL SELECT jsonb_build_array("imageUrl", "details", "brochureUrl", "socialImage")::text FROM "public"."Product"
   UNION ALL SELECT to_jsonb("url")::text FROM "public"."Image"
  )
  SELECT candidate.url
  FROM candidates AS candidate
  WHERE EXISTS (SELECT 1 FROM retained WHERE strpos(retained.payload, candidate.needle) > 0)
 `;
 const inUse = new Set(referenced.map(({ url }) => url));
 for (const [url, key] of candidates) {
  if (inUse.has(url)) continue;
  if (key.startsWith('https://')) { const {del} = await import('@vercel/blob'); await del(key); }
  else { const {deleteFromR2} = await import('@/lib/storage/r2'); await deleteFromR2(key); }
 }
}
