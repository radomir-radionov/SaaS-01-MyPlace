-- Per-item catalogue ratings (denormalized aggregates on services and goods).

ALTER TABLE public.services
    ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3, 2) NULL,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.goods
    ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3, 2) NULL,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

-- Demo Cafe: seed ratings for selected services (by name).
UPDATE public.services AS s
SET
    average_rating = v.average_rating,
    review_count = v.review_count
FROM public.businesses AS b
INNER JOIN (
    VALUES
        ('Espresso drink', 4.80, 12),
        ('Cortado', 4.50, 6),
        ('Cappuccino', 4.70, 9),
        ('Flat white', 4.90, 15),
        ('Pour-over V60', 4.85, 11),
        ('Cold brew', 4.60, 8),
        ('Chai latte', 4.40, 5),
        ('Americano', 4.30, 4),
        ('Mocha', 4.55, 7),
        ('Iced latte', 4.65, 10),
        ('Nitro cold brew', 4.75, 13),
        ('Lunch combo', 4.80, 18),
        ('Avocado toast', 4.70, 14),
        ('Brewing masterclass', 5.00, 22)
) AS v(name, average_rating, review_count) ON b.slug = 'demo-cafe'
WHERE s.business_id = b.id AND s.name = v.name;

-- Explicitly unrated beverages (NULL average, zero count).
UPDATE public.services AS s
SET average_rating = NULL, review_count = 0
FROM public.businesses AS b
WHERE s.business_id = b.id
    AND b.slug = 'demo-cafe'
    AND s.name IN (
        'Matcha latte',
        'Fresh orange juice',
        'Seasonal signature drink',
        'Hot chocolate',
        'Lemon iced tea',
        'Sparkling water',
        'Turmeric golden milk',
        'Hibiscus refresher',
        'Rose latte'
    );

-- Demo Cafe: seed ratings for selected goods.
UPDATE public.goods AS g
SET
    average_rating = v.average_rating,
    review_count = v.review_count
FROM public.businesses AS b
INNER JOIN (
    VALUES
        ('House blend beans', 4.70, 24),
        ('Colombia microlot', 4.90, 16),
        ('Reusable cup 12oz', 4.50, 31),
        ('Ceramic mug', 4.60, 12),
        ('Maple oat cookies', 4.80, 19)
) AS v(name, average_rating, review_count) ON b.slug = 'demo-cafe'
WHERE g.business_id = b.id AND g.name = v.name;
