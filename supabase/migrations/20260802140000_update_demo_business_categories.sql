-- Align shared demo businesses with launch category presets.
UPDATE public.businesses
SET category = CASE slug
    WHEN 'demo-salon' THEN 'Beauty'
    WHEN 'demo-tattoo' THEN 'Beauty'
    WHEN 'demo-craftsman' THEN 'Handmade'
    ELSE category
END
WHERE slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
  AND category IS DISTINCT FROM CASE slug
    WHEN 'demo-salon' THEN 'Beauty'
    WHEN 'demo-tattoo' THEN 'Beauty'
    WHEN 'demo-craftsman' THEN 'Handmade'
    ELSE category
END;
