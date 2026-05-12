-- Demo catalog seed (split out because 20260211120000_initial_schema ran before seed was added).
-- Safe if businesses/services already exist (slug / name guards).

INSERT INTO public.businesses (slug, name, email, password, description, category, address, phone, business_hours)
VALUES
    (
        'demo-cafe',
        'Demo Cafe',
        'cafe@example.test',
        'seed-not-for-production',
        'Neighborhood cafe for local listings and reviews.',
        'Food',
        '123 Main St',
        '+1 555-0100',
        'Mon–Fri 7:00–18:00'
    ),
    (
        'demo-salon',
        'Demo Salon',
        'salon@example.test',
        'seed-not-for-production',
        'Hair and beauty for dashboard and catalog checks.',
        'Beauty',
        '456 Oak Ave',
        '+1 555-0200',
        'Tue–Sat 9:00–20:00'
    )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services (business_id, name, description, duration, price, category, active)
SELECT b.id, v.name, v.description, v.duration, v.price, v.category, true
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-cafe', 'Espresso drink', 'Your choice of milk.', 10, 4.50, 'Beverages'),
        ('demo-cafe', 'Lunch combo', 'Soup, sandwich, and drink.', 30, 14.00, 'Food'),
        ('demo-salon', 'Haircut', 'Cut and light styling.', 45, 35.00, 'Hair'),
        ('demo-salon', 'Color treatment', 'Full color or partial highlights.', 120, 85.00, 'Hair')
) AS v(slug, name, description, duration, price, category) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id AND s.name = v.name
);

INSERT INTO public.goods (business_id, name, description, price, category, active)
SELECT b.id, v.name, v.description, v.price, v.category, true
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-cafe', 'House blend beans', '500g bag, medium roast.', 14.99, 'Retail'),
        ('demo-salon', 'Styling paste', 'Matte finish, travel size.', 18.00, 'Retail')
) AS v(slug, name, description, price, category) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.goods g
    WHERE g.business_id = b.id AND g.name = v.name
);

INSERT INTO public.reviews (business_id, rating, comment, author_name, submitter_fingerprint)
SELECT b.id, v.rating, v.comment, v.author_name, v.submitter_fingerprint
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-cafe', 5, 'Great coffee and friendly staff.', 'Alex', 'seed-fp-demo-1'),
        ('demo-cafe', 4, 'Busy at lunch but worth the wait.', 'Jordan', 'seed-fp-demo-2'),
        ('demo-salon', 5, 'Best cut I''ve had in years.', 'Sam', 'seed-fp-demo-3')
) AS v(slug, rating, comment, author_name, submitter_fingerprint) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.reviews r
    WHERE r.business_id = b.id AND r.submitter_fingerprint = v.submitter_fingerprint
);

-- PostgREST roles must be able to read/write these tables (same as 20260512130000_grant_api_public_business_catalog.sql).
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.businesses TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.services TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.goods TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reviews TO service_role;
GRANT SELECT ON TABLE public.businesses TO anon, authenticated;
GRANT SELECT ON TABLE public.services TO anon, authenticated;
GRANT SELECT ON TABLE public.goods TO anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
