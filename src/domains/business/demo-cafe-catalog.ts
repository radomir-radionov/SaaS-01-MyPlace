/**
 * Demo Cafe catalog seed (~30 services, ~50 products).
 * Kept in sync with supabase/migrations/20260517140000_seed_demo_cafe_catalog_expansion.sql
 * and 20260517150000_seed_demo_cafe_beverages_expansion.sql
 * and 20260522113000_seed_demo_cafe_store_expansion.sql
 */

export type DemoCafeServiceSeed = {
  name: string;
  description: string;
  price: string;
  category: string;
  averageRating?: number;
  reviewCount?: number;
};

export type DemoCafeProductSeed = {
  name: string;
  description: string;
  price: string;
  category: string;
  averageRating?: number;
  reviewCount?: number;
};

export const DEMO_CAFE_SERVICES: DemoCafeServiceSeed[] = [
  {
    name: "Espresso drink",
    description: "Single or double shot with your choice of milk.",
    price: "4.50",
    category: "Beverages",
    averageRating: 4.8,
    reviewCount: 12,
  },
  {
    name: "Cortado",
    description: "Equal parts espresso and steamed milk.",
    price: "4.75",
    category: "Beverages",
    averageRating: 4.5,
    reviewCount: 6,
  },
  {
    name: "Cappuccino",
    description: "Espresso, steamed milk, and dense foam.",
    price: "5.25",
    category: "Beverages",
    averageRating: 4.7,
    reviewCount: 9,
  },
  {
    name: "Flat white",
    description: "Double ristretto with microfoam.",
    price: "5.50",
    category: "Beverages",
    averageRating: 4.9,
    reviewCount: 15,
  },
  {
    name: "Pour-over V60",
    description: "Single-origin filter coffee brewed to order.",
    price: "6.00",
    category: "Beverages",
    averageRating: 4.85,
    reviewCount: 11,
  },
  {
    name: "Cold brew",
    description: "18-hour steep, served over ice.",
    price: "5.00",
    category: "Beverages",
    averageRating: 4.6,
    reviewCount: 8,
  },
  {
    name: "Matcha latte",
    description: "Ceremonial grade matcha with oat or dairy milk.",
    price: "5.75",
    category: "Beverages",
  },
  {
    name: "Chai latte",
    description: "House spice blend with steamed milk.",
    price: "5.25",
    category: "Beverages",
    averageRating: 4.4,
    reviewCount: 5,
  },
  {
    name: "Fresh orange juice",
    description: "Pressed to order, no added sugar.",
    price: "4.00",
    category: "Beverages",
  },
  {
    name: "Seasonal signature drink",
    description: "Rotating creation from the bar team.",
    price: "6.50",
    category: "Beverages",
  },
  {
    name: "Americano",
    description: "Espresso diluted with hot water.",
    price: "4.00",
    category: "Beverages",
    averageRating: 4.3,
    reviewCount: 4,
  },
  {
    name: "Mocha",
    description: "Espresso, chocolate, and steamed milk.",
    price: "5.50",
    category: "Beverages",
    averageRating: 4.55,
    reviewCount: 7,
  },
  {
    name: "Iced latte",
    description: "Double espresso over ice with cold milk.",
    price: "5.75",
    category: "Beverages",
    averageRating: 4.65,
    reviewCount: 10,
  },
  {
    name: "Hot chocolate",
    description: "Rich cocoa with steamed milk and whipped cream.",
    price: "4.50",
    category: "Beverages",
  },
  {
    name: "Lemon iced tea",
    description: "Cold-brewed black tea with fresh lemon.",
    price: "4.25",
    category: "Beverages",
  },
  {
    name: "Sparkling water",
    description: "Chilled still or sparkling, citrus optional.",
    price: "3.00",
    category: "Beverages",
  },
  {
    name: "Turmeric golden milk",
    description: "Spiced turmeric latte with honey and oat milk.",
    price: "5.50",
    category: "Beverages",
  },
  {
    name: "Hibiscus refresher",
    description: "Tart hibiscus tea over ice with mint.",
    price: "4.75",
    category: "Beverages",
  },
  {
    name: "Nitro cold brew",
    description: "Nitrogen-infused cold brew, creamy finish.",
    price: "6.25",
    category: "Beverages",
    averageRating: 4.75,
    reviewCount: 13,
  },
  {
    name: "Rose latte",
    description: "Espresso with rose syrup and steamed milk.",
    price: "6.00",
    category: "Beverages",
  },
  {
    name: "Lunch combo",
    description: "Soup, sandwich, and drink.",
    price: "14.00",
    category: "Food",
    averageRating: 4.8,
    reviewCount: 18,
  },
  {
    name: "Avocado toast",
    description: "Sourdough, smashed avo, chili flakes, lemon.",
    price: "11.50",
    category: "Food",
    averageRating: 4.7,
    reviewCount: 14,
  },
  {
    name: "Granola bowl",
    description: "House granola, yogurt, seasonal fruit, honey.",
    price: "9.50",
    category: "Food",
  },
  {
    name: "Croissant & coffee",
    description: "Butter croissant with any espresso drink.",
    price: "8.50",
    category: "Food",
  },
  {
    name: "Afternoon pastry plate",
    description: "Chef selection of two pastries to share.",
    price: "12.00",
    category: "Food",
  },
  {
    name: "Brewing masterclass",
    description: "Private session with our head barista.",
    price: "85.00",
    category: "Bookings",
    averageRating: 5,
    reviewCount: 22,
  },
  {
    name: "Cafe setup consult",
    description: "Equipment layout and workflow for new cafes.",
    price: "120.00",
    category: "Consulting",
  },
  {
    name: "Private cupping session",
    description: "Guided tasting of four seasonal lots.",
    price: "45.00",
    category: "Bookings",
  },
  {
    name: "Latte art workshop",
    description: "Small group, milk texturing and pouring basics.",
    price: "55.00",
    category: "Bookings",
  },
  {
    name: "Office catering tasting",
    description: "On-site sampling for teams of 8–20.",
    price: "150.00",
    category: "Events",
  },
];

export const DEMO_CAFE_PRODUCTS: DemoCafeProductSeed[] = [
  {
    name: "House blend beans",
    description: "500g bag, medium roast, chocolate and hazelnut.",
    price: "14.99",
    category: "Coffee",
    averageRating: 4.7,
    reviewCount: 24,
  },
  {
    name: "Colombia microlot",
    description: "Floral notes with citrus acidity. 250g.",
    price: "24.00",
    category: "Coffee",
    averageRating: 4.9,
    reviewCount: 16,
  },
  {
    name: "Ethiopia Yirgacheffe",
    description: "Floral, citrus, and tea-like acidity. 250g.",
    price: "24.00",
    category: "Coffee",
  },
  {
    name: "Colombia Geisha",
    description: "Rare microlot with jasmine and bergamot. 125g.",
    price: "58.00",
    category: "Coffee",
  },
  {
    name: "Kenya AA",
    description: "Blackcurrant and tomato brightness. 250g.",
    price: "26.00",
    category: "Coffee",
  },
  {
    name: "Brazil Santos",
    description: "Nutty, low acidity everyday espresso. 1kg.",
    price: "32.00",
    category: "Coffee",
  },
  {
    name: "Decaf Swiss Water",
    description: "Chemical-free decaf, caramel finish. 250g.",
    price: "18.00",
    category: "Coffee",
  },
  {
    name: "Espresso beans 1kg",
    description: "House espresso blend for home machines.",
    price: "28.00",
    category: "Coffee",
  },
  {
    name: "Cold brew bottle",
    description: "750ml ready-to-drink, rotating origin.",
    price: "12.00",
    category: "Retail",
  },
  {
    name: "Gift box trio",
    description: "Three 100g bags with tasting notes.",
    price: "42.00",
    category: "Coffee",
  },
  {
    name: "Reusable cup 12oz",
    description: "Double-wall steel, cafe branding.",
    price: "22.00",
    category: "Merch",
    averageRating: 4.5,
    reviewCount: 31,
  },
  {
    name: "Ceramic mug",
    description: "Hand-glazed, dishwasher safe.",
    price: "18.00",
    category: "Merch",
    averageRating: 4.6,
    reviewCount: 12,
  },
  {
    name: "Hand grinder",
    description: "Burr grinder for travel and camping.",
    price: "45.00",
    category: "Equipment",
  },
  {
    name: "Aeropress kit",
    description: "Brewer, filters, and recipe card.",
    price: "38.00",
    category: "Equipment",
  },
  {
    name: "V60 dripper set",
    description: "Dripper, carafe, and filter pack.",
    price: "52.00",
    category: "Equipment",
  },
  {
    name: "French press",
    description: "1L borosilicate glass press.",
    price: "34.00",
    category: "Equipment",
  },
  {
    name: "Maple oat cookies",
    description: "Six-pack, baked in-house daily.",
    price: "8.50",
    category: "Pantry",
    averageRating: 4.8,
    reviewCount: 19,
  },
  {
    name: "Almond croissant pack",
    description: "Four frozen croissants to bake at home.",
    price: "14.00",
    category: "Pantry",
  },
  {
    name: "Dark chocolate bar",
    description: "70% single-origin, paired with espresso.",
    price: "6.50",
    category: "Pantry",
  },
  {
    name: "Honeycomb brittle",
    description: "Small-batch, salted caramel coating.",
    price: "7.00",
    category: "Pantry",
  },
  {
    name: "Espresso tonic cans",
    description: "Four-pack of sparkling espresso tonic.",
    price: "10.50",
    category: "Retail",
  },
  {
    name: "Oat milk carton",
    description: "Barista oat milk for home espresso.",
    price: "4.50",
    category: "Retail",
  },
  {
    name: "Vanilla syrup bottle",
    description: "House vanilla syrup in a 250ml bottle.",
    price: "9.00",
    category: "Retail",
  },
  {
    name: "Caramel syrup bottle",
    description: "Small-batch caramel syrup for lattes.",
    price: "9.00",
    category: "Retail",
  },
  {
    name: "Paper filter pack",
    description: "Natural paper filters for V60 brewers.",
    price: "8.00",
    category: "Equipment",
  },
  {
    name: "Digital scale",
    description: "Compact brewing scale with timer.",
    price: "32.00",
    category: "Equipment",
  },
  {
    name: "Milk frothing pitcher",
    description: "Stainless pitcher for latte art practice.",
    price: "18.00",
    category: "Equipment",
  },
  {
    name: "Knock box",
    description: "Countertop espresso puck knock box.",
    price: "24.00",
    category: "Equipment",
  },
  {
    name: "Tamping mat",
    description: "Silicone corner mat for home baristas.",
    price: "14.00",
    category: "Equipment",
  },
  {
    name: "Coffee scoop",
    description: "Stainless scoop with bag clip.",
    price: "11.00",
    category: "Equipment",
  },
  {
    name: "Travel brewer",
    description: "Lightweight immersion brewer for trips.",
    price: "36.00",
    category: "Equipment",
  },
  {
    name: "Chemex filters",
    description: "Pre-folded filters for six-cup brewers.",
    price: "13.00",
    category: "Equipment",
  },
  {
    name: "Canvas tote",
    description: "Heavy cotton tote with cafe artwork.",
    price: "16.00",
    category: "Merch",
  },
  {
    name: "Enamel pin set",
    description: "Three coffee-themed enamel pins.",
    price: "12.00",
    category: "Merch",
  },
  {
    name: "Cafe sticker pack",
    description: "Six vinyl stickers for laptops and bottles.",
    price: "6.00",
    category: "Merch",
  },
  {
    name: "Ribbed beanie",
    description: "Soft knit beanie with woven logo tag.",
    price: "20.00",
    category: "Merch",
  },
  {
    name: "Barista apron",
    description: "Canvas apron with cross-back straps.",
    price: "39.00",
    category: "Merch",
  },
  {
    name: "Seasonal jam",
    description: "Small-batch fruit jam for pastries.",
    price: "7.50",
    category: "Pantry",
  },
  {
    name: "Biscotti box",
    description: "Almond biscotti baked for coffee pairing.",
    price: "10.00",
    category: "Pantry",
  },
  {
    name: "Hazelnut spread",
    description: "Roasted hazelnut cocoa spread.",
    price: "8.50",
    category: "Pantry",
  },
  {
    name: "Granola refill",
    description: "500g bag of house granola.",
    price: "11.00",
    category: "Pantry",
  },
  {
    name: "Lemon loaf",
    description: "Whole citrus loaf for sharing.",
    price: "18.00",
    category: "Pantry",
  },
  {
    name: "Espresso brownie box",
    description: "Four dense espresso brownies.",
    price: "13.00",
    category: "Pantry",
  },
  {
    name: "Breakfast bundle",
    description: "Granola, jam, and house blend beans.",
    price: "31.00",
    category: "Pantry",
  },
  {
    name: "Rwanda single origin",
    description: "Red fruit and black tea notes. 250g.",
    price: "23.00",
    category: "Coffee",
  },
  {
    name: "Guatemala Antigua",
    description: "Chocolate, orange peel, and almond. 250g.",
    price: "22.00",
    category: "Coffee",
  },
  {
    name: "Sumatra Mandheling",
    description: "Full body with cedar and spice. 250g.",
    price: "21.00",
    category: "Coffee",
  },
  {
    name: "Espresso sample flight",
    description: "Four 100g espresso roasts with brew notes.",
    price: "34.00",
    category: "Coffee",
  },
  {
    name: "Subscription starter kit",
    description: "Two bags, filters, and a brew guide.",
    price: "48.00",
    category: "Coffee",
  },
  {
    name: "Coffee gift card",
    description: "Digital store credit for cafe pickup.",
    price: "25.00",
    category: "Retail",
  },
];
