-- Demo cafe: profile + catalog images (Niche prototype Unsplash URLs).

UPDATE public.businesses
SET
    logo = 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=200&h=200&auto=format&fit=crop',
    banner = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=2000&auto=format&fit=crop'
WHERE slug = 'demo-cafe'
  AND (logo IS NULL OR banner IS NULL);

UPDATE public.services AS s
SET image = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'
FROM public.businesses AS b
WHERE b.id = s.business_id
  AND b.slug = 'demo-cafe'
  AND s.name = 'Espresso drink'
  AND s.image IS NULL;

UPDATE public.services AS s
SET image = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&h=400&auto=format&fit=crop'
FROM public.businesses AS b
WHERE b.id = s.business_id
  AND b.slug = 'demo-cafe'
  AND s.name = 'Lunch combo'
  AND s.image IS NULL;

UPDATE public.goods AS g
SET image = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'
FROM public.businesses AS b
WHERE b.id = g.business_id
  AND b.slug = 'demo-cafe'
  AND g.name = 'House blend beans'
  AND g.image IS NULL;
