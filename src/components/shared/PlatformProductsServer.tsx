import { prisma } from "@/lib/db/prisma";
import PlatformProductsCarousel from "./PlatformProductsCarousel";

import { unstable_cache } from "next/cache";
import { PRODUCT_CONTENT_TAG, PUBLISHED_PAGE_TTL } from "@/lib/published-content/constants";

const getPlatformProducts = unstable_cache(
  (platformId: string) => prisma.product.findMany({
    where: { platforms: { has: platformId }, isListed: true, isDraft: false },
    select: { id: true, slug: true, name: true, modelCode: true, description: true, imageUrl: true },
    orderBy: { order: "asc" },
  }),
  ["public-platform-product-cards"],
  { tags: [PRODUCT_CONTENT_TAG], revalidate: PUBLISHED_PAGE_TTL },
);

export default async function PlatformProductsServer({ platformId }: { platformId: string }) {
  let products;
  try {
    products = await getPlatformProducts(platformId);
  } catch (error) {
    console.error(`Failed to load products for platform "${platformId}":`, error);
    return null;
  }

  if (!products || products.length === 0) {
    return null;
  }

  return <PlatformProductsCarousel products={products} />;
}
