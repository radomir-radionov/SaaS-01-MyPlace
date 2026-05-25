-- Free plan allows one active seller page; additional owned pages stay inactive until upgraded or switched.
ALTER TABLE public.businesses
ADD COLUMN IF NOT EXISTS page_active BOOLEAN NOT NULL DEFAULT true;

COMMENT ON COLUMN public.businesses.page_active IS
  'When false, the page is hidden from public catalog and owner mutations are blocked. Free tier allows one active page per owner.';

CREATE INDEX IF NOT EXISTS businesses_owner_page_active_idx
  ON public.businesses (owner_user_id, page_active)
  WHERE owner_user_id IS NOT NULL;
