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
