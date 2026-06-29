-- Link reviews to authenticated authors for a short post-submit edit window.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS author_user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS reviews_author_user_id_idx
  ON public.reviews (author_user_id)
  WHERE author_user_id IS NOT NULL;
