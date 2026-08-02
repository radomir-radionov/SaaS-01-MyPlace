-- Demo Salon: 20 portfolio images for testing the full gallery (preview still shows 6).
UPDATE public.businesses b
SET social_links = jsonb_build_array(
    jsonb_build_object(
        'name',
        'Google',
        'url',
        'https://maps.google.com/?q=Demo+Salon+456+Oak+Ave+Minsk'
    )
) || (
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'name',
                'portfolio-image:' || (t.ord - 1),
                'url',
                t.url
            )
            ORDER BY t.ord
        ),
        '[]'::jsonb
    )
    FROM unnest(
        ARRAY[
            'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1633681926022-84c23e8cb04d?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1521590832167-19bcbf4a41f2?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1527796830451-896841dca211?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1605497788044-598018e1e726?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1516975080664-ed2fc6c32956?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1503950228165-030896000785?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1620335254520-574bf221039e?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1560867253-15adbd9f4cf9?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1585747860715-e8f7ef88a47a?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1610994063735-f929797ba074?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1634449571010-14989ede4c48?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1595475669458-9599b2a87082?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=400&h=400&auto=format&fit=crop'
        ]
    ) WITH ORDINALITY AS t(url, ord)
)
WHERE b.slug = 'demo-salon';
