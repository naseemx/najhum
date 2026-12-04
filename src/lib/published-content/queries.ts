import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import type { ImportMetadata } from '@/lib/solution-import/types';
import { PUBLISHED_PAGE_TTL, publishedPageTag, type PublishedKind } from './constants';

export type PublishedDocument = {
  html: string;
  metadata: ImportMetadata;
  hasCss: boolean;
  scriptCount: number;
};

type PublishedPage = {
  id: string;
  slug: string;
  isListed: boolean;
  noIndex: boolean;
  revisionId: string;
  document: PublishedDocument;
};

type PublishedAssets = { slug: string; css: string | null; scripts: string[] | null };

const revisionJoins = {
  products: Prisma.sql`FROM "public"."Product" p JOIN "public"."ProductRevision" r ON r."productId" = p."id"`,
  solutions: Prisma.sql`FROM "public"."Solution" p JOIN "public"."SolutionRevision" r ON r."solutionId" = p."id"`,
  portfolio: Prisma.sql`FROM "public"."PortfolioProject" p JOIN "public"."PortfolioRevision" r ON r."projectId" = p."id"`,
};

/** The current revision's content date stays stable while an unpublished draft is edited. */
export function readListedRevisionDates(kind: 'products' | 'solutions') {
  return prisma.$queryRaw<{ slug: string; lastModified: Date }[]>`
    SELECT COALESCE(NULLIF(p."slug", ''), p."id") AS "slug", r."createdAt" AS "lastModified"
    ${revisionJoins[kind]}
    WHERE NOT p."isDraft" AND p."isListed" AND p."contentMode" = 'HTML'
      AND r."id" = p."publishedRevisionId"
  `;
}

function currentPublication(kind: PublishedKind, address: string) {
  const match = kind === 'products'
    ? Prisma.sql`(p."slug" = ${address} OR p."id" = ${address})`
    : Prisma.sql`p."slug" = ${address}`;
  return Prisma.sql`
    ${revisionJoins[kind]}
    WHERE ${match} AND NOT p."isDraft" AND p."contentMode" = 'HTML'
      AND r."id" = p."publishedRevisionId"
  `;
}

async function readPage(kind: PublishedKind, address: string) {
  const visibility = kind === 'portfolio'
    ? Prisma.sql`true AS "isListed", p."noIndex"`
    : Prisma.sql`p."isListed", NOT p."isListed" AS "noIndex"`;
  const [page] = await prisma.$queryRaw<PublishedPage[]>`
    SELECT p."id", COALESCE(NULLIF(p."slug", ''), p."id") AS "slug", r."id" AS "revisionId",
      ${visibility},
      jsonb_build_object(
        'html', r."document"->'html',
        'metadata', r."document"->'metadata',
        'hasCss', COALESCE(r."document"->>'css', '') <> '',
        'scriptCount', CASE WHEN jsonb_typeof(r."document"->'scripts') = 'array'
          THEN jsonb_array_length(r."document"->'scripts') ELSE 0 END
      ) AS "document"
    ${currentPublication(kind, address)}
    ORDER BY (p."slug" = ${address}) DESC NULLS LAST
    LIMIT 1
  `;
  return page ?? null;
}

async function readAssets(kind: PublishedKind, address: string, revision: string) {
  const [assets] = await prisma.$queryRaw<PublishedAssets[]>`
    SELECT COALESCE(NULLIF(p."slug", ''), p."id") AS "slug",
      r."document"->>'css' AS "css", r."document"->'scripts' AS "scripts"
    ${currentPublication(kind, address)} AND r."id" = ${revision}
    LIMIT 1
  `;
  return assets ?? null;
}

function publicationCache(kind: PublishedKind, address: string) {
  return { tags: [publishedPageTag(kind, address)], revalidate: PUBLISHED_PAGE_TTL };
}

// Metadata and page rendering share the same projected read within the request.
export const getPublishedPage = cache(async (kind: PublishedKind, address: string) => {
  if (address.length > 100) return null;
  return unstable_cache(readPage, ['public-page-projection-v1'], publicationCache(kind, address))(kind, address);
});

// CSS and all scripts for one revision share a cache entry, avoiding a read per file.
export async function getPublishedAssets(kind: PublishedKind, address: string, revision: string) {
  if (address.length > 100 || revision.length > 100) return null;
  return unstable_cache(readAssets, ['public-assets-projection-v1'], publicationCache(kind, address))(kind, address, revision);
}
