-- Normalize business.category to launch presets (beauty + handmade buckets).

UPDATE public.businesses
SET category = CASE
    WHEN trim(category) IN ('Beauty', 'Handmade', 'General', 'Other') THEN trim(category)
    WHEN trim(category) IN (
        'Beauty & Care',
        'Beauty',
        'Beauty & Salon',
        'Hair Salon',
        'Barber',
        'Nails & Manicure',
        'Makeup & Lashes',
        'Spa & Wellness',
        'Massage Therapy',
        'Tattoo & Piercing'
    ) THEN 'Beauty'
    WHEN trim(category) IN (
        'Handmade & Gifts',
        'Handmade & Crafts',
        'Candles & Home Decor',
        'Gifts & Flowers',
        'Jewelry',
        'Fashion & Apparel',
        'Art & Gallery'
    ) THEN 'Handmade'
    WHEN category IS NULL OR trim(category) = '' THEN 'General'
    ELSE 'Other'
END
WHERE category IS DISTINCT FROM CASE
    WHEN trim(category) IN ('Beauty', 'Handmade', 'General', 'Other') THEN trim(category)
    WHEN trim(category) IN (
        'Beauty & Care',
        'Beauty',
        'Beauty & Salon',
        'Hair Salon',
        'Barber',
        'Nails & Manicure',
        'Makeup & Lashes',
        'Spa & Wellness',
        'Massage Therapy',
        'Tattoo & Piercing'
    ) THEN 'Beauty'
    WHEN trim(category) IN (
        'Handmade & Gifts',
        'Handmade & Crafts',
        'Candles & Home Decor',
        'Gifts & Flowers',
        'Jewelry',
        'Fashion & Apparel',
        'Art & Gallery'
    ) THEN 'Handmade'
    WHEN category IS NULL OR trim(category) = '' THEN 'General'
    ELSE 'Other'
END;
