-- Custom catalogue category tabs (services vs products), independent of item rows.
ALTER TABLE public.businesses
ADD COLUMN IF NOT EXISTS catalog_categories JSONB;

COMMENT ON COLUMN public.businesses.catalog_categories IS
  'Optional { "services": string[], "products": string[] } for empty catalogue tabs.';
