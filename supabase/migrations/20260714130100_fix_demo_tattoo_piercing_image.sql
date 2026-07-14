-- Force Ear piercing to a working Unsplash asset (repair migration only filled null images).
UPDATE public.services s
SET
  image = 'https://images.unsplash.com/photo-1609501676725-71840f7472ce?q=80&w=400&h=400&auto=format&fit=crop',
  images = ARRAY[
    'https://images.unsplash.com/photo-1609501676725-71840f7472ce?q=80&w=400&h=400&auto=format&fit=crop'
  ]::text[]
    || COALESCE(s.images[2:6], ARRAY[]::text[])
FROM public.businesses b
WHERE b.id = s.business_id
  AND b.slug = 'demo-tattoo'
  AND s.name = 'Ear piercing';
