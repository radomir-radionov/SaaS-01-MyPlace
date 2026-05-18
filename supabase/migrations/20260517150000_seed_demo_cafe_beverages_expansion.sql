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
