-- Run in Supabase SQL Editor BEFORE deploying this update.
-- Additive only: preserves all current content, revisions and upload settings.
BEGIN;
ALTER TABLE "Solution" ADD COLUMN IF NOT EXISTS "slugHistory" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "slugHistory" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PortfolioProject" ADD COLUMN IF NOT EXISTS "slugHistory" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE INDEX IF NOT EXISTS "Solution_slugHistory_idx" ON "Solution" USING GIN ("slugHistory");
CREATE INDEX IF NOT EXISTS "Product_slugHistory_idx" ON "Product" USING GIN ("slugHistory");
CREATE INDEX IF NOT EXISTS "PortfolioProject_slugHistory_idx" ON "PortfolioProject" USING GIN ("slugHistory");
COMMIT;
