-- Normalize demo business addresses for city-level explore SEO (Street, City, Country).

UPDATE public.businesses
SET address = '123 Main St, Minsk, Belarus'
WHERE slug = 'demo-cafe'
  AND address = '123 Main St';

UPDATE public.businesses
SET address = '456 Oak Ave, Minsk, Belarus'
WHERE slug = 'demo-salon'
  AND address = '456 Oak Ave';
