-- Run in Supabase SQL Editor before deploying the SEO dashboard.
CREATE TABLE IF NOT EXISTS public."SeoSettings" (
  "id" TEXT PRIMARY KEY,
  "value" JSONB NOT NULL
);

ALTER TABLE public."SeoSettings" ENABLE ROW LEVEL SECURITY;
