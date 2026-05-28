-- Per-item currency for services and products (USD, EUR, RUB, BYN).

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_currency_check'
  ) THEN
    ALTER TABLE public.services
      ADD CONSTRAINT services_currency_check
      CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_currency_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_currency_check
      CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN'));
  END IF;
END $$;
