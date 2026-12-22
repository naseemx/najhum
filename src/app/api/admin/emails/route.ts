import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireSameOrigin } from '@/lib/auth/require-admin';
import { saveMailSettings } from '@/lib/contact-mail/settings';
import { handleApiError } from '@/lib/utils/api-error';

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin(request);
    requireSameOrigin(request);
    const settings = await saveMailSettings(await request.json().catch(() => null));
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}
