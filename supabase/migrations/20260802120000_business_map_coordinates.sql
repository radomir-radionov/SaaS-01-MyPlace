-- Pin coordinates for storefront map (Nominatim forward-geocode of address alone can drift).
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS map_latitude double precision,
  ADD COLUMN IF NOT EXISTS map_longitude double precision;
