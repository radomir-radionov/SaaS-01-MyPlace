-- Demo salon: Color treatment shows up to 3 photos on the catalogue card.

UPDATE public.services AS s
SET
  image = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop',
  images = ARRAY[
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=400&h=400&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?q=80&w=400&h=400&auto=format&fit=crop'
  ]::text[]
FROM public.businesses AS b
WHERE s.business_id = b.id
  AND b.slug = 'demo-salon'
  AND s.name = 'Color treatment';
