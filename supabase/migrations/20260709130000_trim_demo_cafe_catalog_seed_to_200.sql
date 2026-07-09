-- Trim synthetic demo-cafe catalog seed items above 200.
-- Keeps named demo items and Seed Service/Product 001–200.

-- Clear soft item refs on reviews that point at rows we are about to delete.
UPDATE public.reviews AS r
SET item_kind = NULL, item_id = NULL
FROM public.businesses AS b
WHERE r.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND r.item_kind = 'service'
  AND r.item_id IN (
    SELECT s.id
    FROM public.services AS s
    WHERE s.business_id = b.id
      AND s.name ~ '^Seed Service [0-9]{3}$'
      AND substring(s.name FROM 14)::integer > 200
  );

UPDATE public.reviews AS r
SET item_kind = NULL, item_id = NULL
FROM public.businesses AS b
WHERE r.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND r.item_kind = 'product'
  AND r.item_id IN (
    SELECT p.id
    FROM public.products AS p
    WHERE p.business_id = b.id
      AND p.name ~ '^Seed Product [0-9]{3}$'
      AND substring(p.name FROM 14)::integer > 200
  );

UPDATE public.business_conversations AS c
SET requested_item_kind = NULL, requested_item_id = NULL
FROM public.businesses AS b
WHERE c.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND c.requested_item_kind = 'service'
  AND c.requested_item_id IN (
    SELECT s.id
    FROM public.services AS s
    WHERE s.business_id = b.id
      AND s.name ~ '^Seed Service [0-9]{3}$'
      AND substring(s.name FROM 14)::integer > 200
  );

UPDATE public.business_conversations AS c
SET requested_item_kind = NULL, requested_item_id = NULL
FROM public.businesses AS b
WHERE c.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND c.requested_item_kind = 'product'
  AND c.requested_item_id IN (
    SELECT p.id
    FROM public.products AS p
    WHERE p.business_id = b.id
      AND p.name ~ '^Seed Product [0-9]{3}$'
      AND substring(p.name FROM 14)::integer > 200
  );

DELETE FROM public.services AS s
USING public.businesses AS b
WHERE s.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND s.name ~ '^Seed Service [0-9]{3}$'
  AND substring(s.name FROM 14)::integer > 200;

DELETE FROM public.products AS p
USING public.businesses AS b
WHERE p.business_id = b.id
  AND b.slug = 'demo-cafe'
  AND p.name ~ '^Seed Product [0-9]{3}$'
  AND substring(p.name FROM 14)::integer > 200;
