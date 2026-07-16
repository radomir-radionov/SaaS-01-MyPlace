-- Remove padded generic gallery URLs from demo catalog items.
-- Earlier seeds appended up to 6 shared stock photos per item; keep only the primary image.

UPDATE public.services s
SET images = ARRAY[COALESCE(NULLIF(btrim(s.image), ''), s.images[1])]::text[]
FROM public.businesses b
WHERE b.id = s.business_id
  AND b.slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
  AND cardinality(s.images) > 1;

UPDATE public.products p
SET images = ARRAY[COALESCE(NULLIF(btrim(p.image), ''), p.images[1])]::text[]
FROM public.businesses b
WHERE b.id = p.business_id
  AND b.slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
  AND cardinality(p.images) > 1;
