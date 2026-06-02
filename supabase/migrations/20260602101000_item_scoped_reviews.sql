-- Scope reviews to a specific catalog item (service or product) when provided.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS item_kind TEXT,
  ADD COLUMN IF NOT EXISTS item_id INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_item_scope_pair_check'
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_item_scope_pair_check
      CHECK (
        (item_kind IS NULL AND item_id IS NULL)
        OR (item_kind IN ('service', 'product') AND item_id IS NOT NULL)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS reviews_item_scope_idx
  ON public.reviews (business_id, item_kind, item_id, created_at DESC);
