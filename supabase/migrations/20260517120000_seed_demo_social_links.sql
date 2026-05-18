-- Demo businesses: social fields for public profile icon row (Instagram, Telegram, Google).
UPDATE public.businesses
SET
    instagram = 'democafe',
    telegram = 'democafe',
    social_links = jsonb_build_array(
        jsonb_build_object(
            'name',
            'Google',
            'url',
            'https://maps.google.com/?q=Demo+Cafe+123+Main+St'
        )
    )
WHERE slug = 'demo-cafe'
  AND (instagram IS NULL OR telegram IS NULL OR social_links IS NULL);
