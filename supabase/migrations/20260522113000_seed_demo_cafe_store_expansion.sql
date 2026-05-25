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
