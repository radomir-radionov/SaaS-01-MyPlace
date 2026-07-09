-- Squashed seed data (demo catalog, pages, galleries)
-- Generated: 2026-07-08T10:31:09Z

-- >>> from 20260512120000_seed_demo_catalog.sql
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


-- >>> from 20260517120000_seed_demo_social_links.sql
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


-- >>> from 20260517130000_seed_demo_catalog_media.sql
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


-- >>> from 20260517140000_seed_demo_cafe_catalog_expansion.sql
-- Expand demo-cafe catalog to ~20 services and ~20 goods (idempotent by name).

INSERT INTO public.services (business_id, name, description, duration, price, category, active, image)
SELECT b.id, v.name, v.description, v.duration, v.price, v.category, true, v.image
FROM public.businesses b
INNER JOIN (
    VALUES
        ('Espresso drink', 'Single or double shot with your choice of milk.', 10, 4.50, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cortado', 'Equal parts espresso and steamed milk.', 10, 4.75, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cappuccino', 'Espresso, steamed milk, and dense foam.', 12, 5.25, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Flat white', 'Double ristretto with microfoam.', 12, 5.50, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Pour-over V60', 'Single-origin filter coffee brewed to order.', 15, 6.00, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cold brew', '18-hour steep, served over ice.', 5, 5.00, 'Beverages', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Matcha latte', 'Ceremonial grade matcha with oat or dairy milk.', 12, 5.75, 'Beverages', 'https://images.unsplash.com/photo-1515823064-d6ff0bcdfca5?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Chai latte', 'House spice blend with steamed milk.', 12, 5.25, 'Beverages', 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Fresh orange juice', 'Pressed to order, no added sugar.', 8, 4.00, 'Beverages', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d50?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Seasonal signature drink', 'Rotating creation from the bar team.', 12, 6.50, 'Beverages', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d930?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Lunch combo', 'Soup, sandwich, and drink.', 30, 14.00, 'Food', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Avocado toast', 'Sourdough, smashed avo, chili flakes, lemon.', 15, 11.50, 'Food', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Granola bowl', 'House granola, yogurt, seasonal fruit, honey.', 10, 9.50, 'Food', 'https://images.unsplash.com/photo-1511690743698-d9d85fbb5061?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Croissant & coffee', 'Butter croissant with any espresso drink.', 15, 8.50, 'Food', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Afternoon pastry plate', 'Chef selection of two pastries to share.', 10, 12.00, 'Food', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Brewing masterclass', 'Private session with our head barista.', 90, 85.00, 'Bookings', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cafe setup consult', 'Equipment layout and workflow for new cafes.', 120, 120.00, 'Consulting', 'https://images.unsplash.com/photo-1541167760496-162955ed8a9f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Private cupping session', 'Guided tasting of four seasonal lots.', 60, 45.00, 'Bookings', 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Latte art workshop', 'Small group, milk texturing and pouring basics.', 75, 55.00, 'Bookings', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Office catering tasting', 'On-site sampling for teams of 8–20.', 90, 150.00, 'Events', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(name, description, duration, price, category, image) ON b.slug = 'demo-cafe'
WHERE NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id AND s.name = v.name
);

INSERT INTO public.goods (business_id, name, description, price, category, active, image)
SELECT b.id, v.name, v.description, v.price, v.category, true, v.image
FROM public.businesses b
INNER JOIN (
    VALUES
        ('House blend beans', '500g bag, medium roast, chocolate and hazelnut.', 14.99, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Colombia microlot', 'Floral notes with citrus acidity. 250g.', 24.00, 'Coffee', 'https://images.unsplash.com/photo-1580915411954-282cb1b0d780?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Ethiopia Yirgacheffe', 'Floral, citrus, and tea-like acidity. 250g.', 24.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Colombia Geisha', 'Rare microlot with jasmine and bergamot. 125g.', 58.00, 'Coffee', 'https://images.unsplash.com/photo-1580915411954-282cb1b0d780?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Kenya AA', 'Blackcurrant and tomato brightness. 250g.', 26.00, 'Coffee', 'https://images.unsplash.com/photo-1611564541472-7e9a310d1ece?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Brazil Santos', 'Nutty, low acidity everyday espresso. 1kg.', 32.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Decaf Swiss Water', 'Chemical-free decaf, caramel finish. 250g.', 18.00, 'Coffee', 'https://images.unsplash.com/photo-1611564541472-7e9a310d1ece?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Espresso beans 1kg', 'House espresso blend for home machines.', 28.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cold brew bottle', '750ml ready-to-drink, rotating origin.', 12.00, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Gift box trio', 'Three 100g bags with tasting notes.', 42.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Reusable cup 12oz', 'Double-wall steel, cafe branding.', 22.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Ceramic mug', 'Hand-glazed, dishwasher safe.', 18.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Hand grinder', 'Burr grinder for travel and camping.', 45.00, 'Equipment', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Aeropress kit', 'Brewer, filters, and recipe card.', 38.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('V60 dripper set', 'Dripper, carafe, and filter pack.', 52.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('French press', '1L borosilicate glass press.', 34.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Maple oat cookies', 'Six-pack, baked in-house daily.', 8.50, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Almond croissant pack', 'Four frozen croissants to bake at home.', 14.00, 'Pantry', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Dark chocolate bar', '70% single-origin, paired with espresso.', 6.50, 'Pantry', 'https://images.unsplash.com/photo-1548907040-4baa97d9c319?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Honeycomb brittle', 'Small-batch, salted caramel coating.', 7.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(name, description, price, category, image) ON b.slug = 'demo-cafe'
WHERE NOT EXISTS (
    SELECT 1
    FROM public.goods g
    WHERE g.business_id = b.id AND g.name = v.name
);

-- Backfill images on rows that predate this migration.
UPDATE public.services AS s
SET image = v.image
FROM public.businesses AS b,
    (VALUES
        ('Espresso drink', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Lunch combo', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Brewing masterclass', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop')
    ) AS v(name, image)
WHERE b.id = s.business_id
  AND b.slug = 'demo-cafe'
  AND s.name = v.name
  AND s.image IS NULL;

UPDATE public.goods AS g
SET image = v.image
FROM public.businesses AS b,
    (VALUES
        ('House blend beans', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Colombia microlot', 'https://images.unsplash.com/photo-1580915411954-282cb1b0d780?q=80&w=400&h=400&auto=format&fit=crop')
    ) AS v(name, image)
WHERE b.id = g.business_id
  AND b.slug = 'demo-cafe'
  AND g.name = v.name
  AND g.image IS NULL;


-- >>> from 20260517150000_seed_demo_cafe_beverages_expansion.sql
-- Add 10 more demo-cafe beverage services (20 total in Beverages category).

INSERT INTO public.services (business_id, name, description, duration, price, category, active, image)
SELECT b.id, v.name, v.description, v.duration, v.price, v.category, true, v.image
FROM public.businesses b
INNER JOIN (
    VALUES
        ('Americano', 'Espresso diluted with hot water.', 8, 4.00, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Mocha', 'Espresso, chocolate, and steamed milk.', 12, 5.50, 'Beverages', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Iced latte', 'Double espresso over ice with cold milk.', 8, 5.75, 'Beverages', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Hot chocolate', 'Rich cocoa with steamed milk and whipped cream.', 10, 4.50, 'Beverages', 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Lemon iced tea', 'Cold-brewed black tea with fresh lemon.', 5, 4.25, 'Beverages', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d50?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Sparkling water', 'Chilled still or sparkling, citrus optional.', 3, 3.00, 'Beverages', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d50?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Turmeric golden milk', 'Spiced turmeric latte with honey and oat milk.', 12, 5.50, 'Beverages', 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Hibiscus refresher', 'Tart hibiscus tea over ice with mint.', 5, 4.75, 'Beverages', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d50?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Nitro cold brew', 'Nitrogen-infused cold brew, creamy finish.', 5, 6.25, 'Beverages', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Rose latte', 'Espresso with rose syrup and steamed milk.', 12, 6.00, 'Beverages', 'https://images.unsplash.com/photo-1515823064-d6ff0bcdfca5?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(name, description, duration, price, category, image) ON b.slug = 'demo-cafe'
WHERE NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id AND s.name = v.name
);


-- >>> from 20260522113000_seed_demo_cafe_store_expansion.sql
-- Add more Demo Cafe store products so browse/search has a larger vertical catalog.

INSERT INTO public.products (business_id, name, description, price, category, active, image)
SELECT b.id, v.name, v.description, v.price, v.category, true, v.image
FROM public.businesses b
INNER JOIN (
    VALUES
        ('Espresso tonic cans', 'Four-pack of sparkling espresso tonic.', 10.50, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Oat milk carton', 'Barista oat milk for home espresso.', 4.50, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Vanilla syrup bottle', 'House vanilla syrup in a 250ml bottle.', 9.00, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Caramel syrup bottle', 'Small-batch caramel syrup for lattes.', 9.00, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Paper filter pack', 'Natural paper filters for V60 brewers.', 8.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Digital scale', 'Compact brewing scale with timer.', 32.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Milk frothing pitcher', 'Stainless pitcher for latte art practice.', 18.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Knock box', 'Countertop espresso puck knock box.', 24.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Tamping mat', 'Silicone corner mat for home baristas.', 14.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Coffee scoop', 'Stainless scoop with bag clip.', 11.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Travel brewer', 'Lightweight immersion brewer for trips.', 36.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Chemex filters', 'Pre-folded filters for six-cup brewers.', 13.00, 'Equipment', 'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Canvas tote', 'Heavy cotton tote with cafe artwork.', 16.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Enamel pin set', 'Three coffee-themed enamel pins.', 12.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Cafe sticker pack', 'Six vinyl stickers for laptops and bottles.', 6.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Ribbed beanie', 'Soft knit beanie with woven logo tag.', 20.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Barista apron', 'Canvas apron with cross-back straps.', 39.00, 'Merch', 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Seasonal jam', 'Small-batch fruit jam for pastries.', 7.50, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Biscotti box', 'Almond biscotti baked for coffee pairing.', 10.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Hazelnut spread', 'Roasted hazelnut cocoa spread.', 8.50, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Granola refill', '500g bag of house granola.', 11.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Lemon loaf', 'Whole citrus loaf for sharing.', 18.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Espresso brownie box', 'Four dense espresso brownies.', 13.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Breakfast bundle', 'Granola, jam, and house blend beans.', 31.00, 'Pantry', 'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Rwanda single origin', 'Red fruit and black tea notes. 250g.', 23.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Guatemala Antigua', 'Chocolate, orange peel, and almond. 250g.', 22.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Sumatra Mandheling', 'Full body with cedar and spice. 250g.', 21.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Espresso sample flight', 'Four 100g espresso roasts with brew notes.', 34.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Subscription starter kit', 'Two bags, filters, and a brew guide.', 48.00, 'Coffee', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('Coffee gift card', 'Digital store credit for cafe pickup.', 25.00, 'Retail', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(name, description, price, category, image) ON b.slug = 'demo-cafe'
WHERE NOT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.business_id = b.id AND p.name = v.name
);


-- >>> from 20260528134500_seed_demo_cafe_100_more_catalog_items.sql
-- Seed 100 additional demo catalog items for demo-cafe.
-- Adds 50 services + 50 products, idempotent by (business_id, name).

-- Services (duration column was dropped in 20260518140000_drop_services_duration.sql).
INSERT INTO public.services (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Service ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded service for catalog browsing and pagination.' AS description,
  (10 + (gs.i % 25))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Consulting'
    WHEN (gs.i % 5) = 1 THEN 'Bookings'
    WHEN (gs.i % 5) = 2 THEN 'Beverages'
    WHEN (gs.i % 5) = 3 THEN 'Food'
    ELSE 'Events'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop&sig=' || gs.i::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(1, 50) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id
      AND s.name = ('Seed Service ' || lpad(gs.i::text, 3, '0'))
  );

-- Products (table was renamed from goods → products in 20260518120000_rename_goods_to_products.sql).
INSERT INTO public.products (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Product ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded product for catalog browsing and pagination.' AS description,
  (5 + (gs.i % 45))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Coffee'
    WHEN (gs.i % 5) = 1 THEN 'Retail'
    WHEN (gs.i % 5) = 2 THEN 'Equipment'
    WHEN (gs.i % 5) = 3 THEN 'Merch'
    ELSE 'Pantry'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop&sig=' || (100 + gs.i)::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(1, 50) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.business_id = b.id
      AND p.name = ('Seed Product ' || lpad(gs.i::text, 3, '0'))
  );


-- >>> from 20260528134600_seed_demo_cafe_500_more_catalog_items.sql
-- Cap synthetic demo-cafe catalog at 200 services + 200 products total
-- (50 from the block above + 150 here). Idempotent by (business_id, name).
-- Continues numbering after the first 50/50 seed (starts at 51).

INSERT INTO public.services (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Service ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded service for catalog browsing and pagination.' AS description,
  (10 + (gs.i % 25))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Consulting'
    WHEN (gs.i % 5) = 1 THEN 'Bookings'
    WHEN (gs.i % 5) = 2 THEN 'Beverages'
    WHEN (gs.i % 5) = 3 THEN 'Food'
    ELSE 'Events'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop&sig=' || gs.i::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(51, 200) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id
      AND s.name = ('Seed Service ' || lpad(gs.i::text, 3, '0'))
  );

INSERT INTO public.products (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Product ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded product for catalog browsing and pagination.' AS description,
  (5 + (gs.i % 45))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Coffee'
    WHEN (gs.i % 5) = 1 THEN 'Retail'
    WHEN (gs.i % 5) = 2 THEN 'Equipment'
    WHEN (gs.i % 5) = 3 THEN 'Merch'
    ELSE 'Pantry'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop&sig=' || (1000 + gs.i)::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(51, 200) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.business_id = b.id
      AND p.name = ('Seed Product ' || lpad(gs.i::text, 3, '0'))
  );


-- >>> from 20260601120000_seed_minsk_belarus_pages.sql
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


-- >>> from 20260601192000_seed_demo_catalog_item_image_galleries.sql
-- Seed gallery images (up to 6) for demo catalog items.
-- Applies to services/products owned by demo businesses (`slug LIKE 'demo-%'`).

WITH gallery AS (
  SELECT ARRAY[
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?q=80&w=1200&auto=format&fit=crop'
  ]::text[] AS base_images
),
demo_businesses AS (
  SELECT id
  FROM public.businesses
  WHERE slug LIKE 'demo-%'
),
service_media AS (
  SELECT
    s.id,
    ARRAY[
      COALESCE(NULLIF(btrim(s.image), ''), (SELECT base_images[1] FROM gallery)),
      (SELECT base_images[2] FROM gallery),
      (SELECT base_images[3] FROM gallery),
      (SELECT base_images[4] FROM gallery),
      (SELECT base_images[5] FROM gallery),
      (SELECT base_images[6] FROM gallery)
    ]::text[] AS images
  FROM public.services s
  JOIN demo_businesses db ON db.id = s.business_id
)
UPDATE public.services s
SET
  images = sm.images,
  image = sm.images[1]
FROM service_media sm
WHERE sm.id = s.id;

WITH gallery AS (
  SELECT ARRAY[
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop'
  ]::text[] AS base_images
),
demo_businesses AS (
  SELECT id
  FROM public.businesses
  WHERE slug LIKE 'demo-%'
),
product_media AS (
  SELECT
    p.id,
    ARRAY[
      COALESCE(NULLIF(btrim(p.image), ''), (SELECT base_images[1] FROM gallery)),
      (SELECT base_images[2] FROM gallery),
      (SELECT base_images[3] FROM gallery),
      (SELECT base_images[4] FROM gallery),
      (SELECT base_images[5] FROM gallery),
      (SELECT base_images[6] FROM gallery)
    ]::text[] AS images
  FROM public.products p
  JOIN demo_businesses db ON db.id = p.business_id
)
UPDATE public.products p
SET
  images = pm.images,
  image = pm.images[1]
FROM product_media pm
WHERE pm.id = p.id;


