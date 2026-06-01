-- Two public catalog pages in Minsk, Belarus (location filter uses address locality).

INSERT INTO public.businesses (slug, name, email, password, description, category, address, phone, business_hours)
VALUES
    (
        'minsk-corner-bakery',
        'Minsk Corner Bakery',
        'bakery-minsk@example.test',
        'seed-not-for-production',
        'Fresh bread, pastries, and coffee in central Minsk.',
        'Food',
        'vulica Kastryčnickaja 23, Minsk, Belarus',
        '+375 17 200-10-01',
        'Daily 7:00–21:00'
    ),
    (
        'minsk-design-studio',
        'Minsk Design Studio',
        'studio-minsk@example.test',
        'seed-not-for-production',
        'Branding, web design, and print for local businesses.',
        'Services',
        'praspiekt Pieramožcaŭ 9, Minsk, Belarus',
        '+375 17 200-10-02',
        'Mon–Fri 10:00–19:00'
    )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services (business_id, name, description, price, category, active)
SELECT b.id, v.name, v.description, v.price, v.category, true
FROM public.businesses b
INNER JOIN (
    VALUES
        ('minsk-corner-bakery', 'Sourdough loaf', 'Daily-baked country sourdough.', 6.50, 'Bakery'),
        ('minsk-corner-bakery', 'Espresso', 'Single-origin espresso shot.', 3.00, 'Cafe'),
        ('minsk-design-studio', 'Logo design', 'Concepts and vector delivery.', 250.00, 'Branding'),
        ('minsk-design-studio', 'Landing page', 'One-page site design and handoff.', 480.00, 'Web')
) AS v(slug, name, description, price, category) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id AND s.name = v.name
);

INSERT INTO public.products (business_id, name, description, price, category, active)
SELECT b.id, v.name, v.description, v.price, v.category, true
FROM public.businesses b
INNER JOIN (
    VALUES
        ('minsk-corner-bakery', 'Honey cake slice', 'Classic medovik portion.', 4.50, 'Pastry'),
        ('minsk-corner-bakery', 'Coffee beans 250g', 'House blend for home brewing.', 12.00, 'Retail'),
        ('minsk-design-studio', 'Brand guidelines PDF', 'Typography, color, and usage rules.', 120.00, 'Deliverables'),
        ('minsk-design-studio', 'Business card print pack', '500 cards, matte finish.', 85.00, 'Print')
) AS v(slug, name, description, price, category) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.business_id = b.id AND p.name = v.name
);

INSERT INTO public.reviews (business_id, rating, comment, author_name, submitter_fingerprint)
SELECT b.id, v.rating, v.comment, v.author_name, v.submitter_fingerprint
FROM public.businesses b
INNER JOIN (
    VALUES
        ('minsk-corner-bakery', 5, 'Best croissants near the center.', 'Hanna', 'seed-fp-minsk-bakery-1'),
        ('minsk-design-studio', 5, 'Clear process and fast revisions.', 'Dzmitry', 'seed-fp-minsk-studio-1')
) AS v(slug, rating, comment, author_name, submitter_fingerprint) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.reviews r
    WHERE r.business_id = b.id AND r.submitter_fingerprint = v.submitter_fingerprint
);
