import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireSameOrigin } from '@/lib/auth/require-admin';
import { prisma } from '@/lib/db/prisma';
import { SEO_TAG } from '@/lib/site-seo/server';
import { seoSettingsSchema } from '@/lib/site-seo/schema';
import { readSitemapSelection } from '@/lib/site-seo/xml';
import { apiErrors, handleApiError } from '@/lib/utils/api-error';

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin(request);
    requireSameOrigin(request);
    const body = await request.json().catch(() => { throw apiErrors.badRequest('Invalid SEO settings request.'); });
    let sitemapPaths: string[] | null = null;
    if (body?.sitemapXml !== null) {
      if (typeof body?.sitemapXml !== 'string' || body.sitemapXml.length > 2_000_000) {
        throw apiErrors.badRequest('Paste sitemap XML or switch to Automatic.');
      }
      try { sitemapPaths = readSitemapSelection(body.sitemapXml); }
      catch (error) {
        throw apiErrors.badRequest(error instanceof Error ? error.message : 'Invalid sitemap XML.');
      }
    }
    const value = seoSettingsSchema.parse({ ...body, sitemapPaths });
    await prisma.seoSettings.upsert({
      where: { id: 'main' },
      create: { id: 'main', value },
      update: { value },
    });
    revalidateTag(SEO_TAG, { expire: 0 });
    revalidatePath('/', 'layout');
    revalidatePath('/sitemap.xml');
    return NextResponse.json({ settings: value });
  } catch (error) {
    return handleApiError(error);
  }
}
