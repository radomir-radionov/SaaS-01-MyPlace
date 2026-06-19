ALTER TABLE public.profiles
  ADD COLUMN bepaid_customer_id text,
  ADD COLUMN bepaid_subscription_id text,
  ADD COLUMN bepaid_subscription_state text,
  ADD COLUMN bepaid_plan_id text,
  ADD COLUMN bepaid_active_to timestamptz;

CREATE UNIQUE INDEX profiles_bepaid_customer_id_uidx
  ON public.profiles (bepaid_customer_id)
  WHERE bepaid_customer_id IS NOT NULL;

CREATE UNIQUE INDEX profiles_bepaid_subscription_id_uidx
  ON public.profiles (bepaid_subscription_id)
  WHERE bepaid_subscription_id IS NOT NULL;

CREATE INDEX profiles_bepaid_subscription_state_idx
  ON public.profiles (bepaid_subscription_state)
  WHERE bepaid_subscription_state IS NOT NULL;
