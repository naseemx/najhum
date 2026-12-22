import { prisma } from '@/lib/db/prisma';
import { defaults, settingsSchema } from './templates';

// Separate JSON row from the SEO editor's "main" settings.
const where = { id: 'contact-email-v1' };
export async function readMailSettings() {
  const row = await prisma.seoSettings.findUnique({ where });
  return row ? settingsSchema.parse(row.value) : defaults;
}

export async function saveMailSettings(input: unknown) {
  const value = settingsSchema.parse(input);
  await prisma.seoSettings.upsert({ where, create: { ...where, value }, update: { value } });
  return value;
}
