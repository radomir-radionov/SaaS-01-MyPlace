/**
 * Demo Cafe catalog seed (~30 services, ~20 goods).
 * Kept in sync with supabase/migrations/20260517140000_seed_demo_cafe_catalog_expansion.sql
 * and 20260517150000_seed_demo_cafe_beverages_expansion.sql
 */

export type DemoCafeServiceSeed = {
  name: string;
  description: string;
  duration: number;
  price: string;
  category: string;
  averageRating?: number;
  reviewCount?: number;
};

export type DemoCafeGoodSeed = {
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
    duration: 10,
    price: "4.50",
    category: "Beverages",
    averageRating: 4.8,
    reviewCount: 12,
  },
  {
    name: "Cortado",
    description: "Equal parts espresso and steamed milk.",
    duration: 10,
    price: "4.75",
    category: "Beverages",
    averageRating: 4.5,
    reviewCount: 6,
  },
  {
    name: "Cappuccino",
    description: "Espresso, steamed milk, and dense foam.",
    duration: 12,
    price: "5.25",
    category: "Beverages",
    averageRating: 4.7,
    reviewCount: 9,
  },
  {
    name: "Flat white",
    description: "Double ristretto with microfoam.",
    duration: 12,
    price: "5.50",
    category: "Beverages",
    averageRating: 4.9,
    reviewCount: 15,
  },
  {
    name: "Pour-over V60",
    description: "Single-origin filter coffee brewed to order.",
    duration: 15,
    price: "6.00",
    category: "Beverages",
    averageRating: 4.85,
    reviewCount: 11,
  },
  {
    name: "Cold brew",
    description: "18-hour steep, served over ice.",
    duration: 5,
    price: "5.00",
    category: "Beverages",
    averageRating: 4.6,
    reviewCount: 8,
  },
  {
    name: "Matcha latte",
    description: "Ceremonial grade matcha with oat or dairy milk.",
    duration: 12,
    price: "5.75",
    category: "Beverages",
  },
  {
    name: "Chai latte",
    description: "House spice blend with steamed milk.",
    duration: 12,
    price: "5.25",
    category: "Beverages",
    averageRating: 4.4,
    reviewCount: 5,
  },
  {
    name: "Fresh orange juice",
    description: "Pressed to order, no added sugar.",
    duration: 8,
    price: "4.00",
    category: "Beverages",
  },
  {
    name: "Seasonal signature drink",
    description: "Rotating creation from the bar team.",
    duration: 12,
    price: "6.50",
    category: "Beverages",
  },
  {
    name: "Americano",
    description: "Espresso diluted with hot water.",
    duration: 8,
    price: "4.00",
    category: "Beverages",
    averageRating: 4.3,
    reviewCount: 4,
  },
  {
    name: "Mocha",
    description: "Espresso, chocolate, and steamed milk.",
    duration: 12,
    price: "5.50",
    category: "Beverages",
    averageRating: 4.55,
    reviewCount: 7,
  },
  {
    name: "Iced latte",
    description: "Double espresso over ice with cold milk.",
    duration: 8,
    price: "5.75",
    category: "Beverages",
    averageRating: 4.65,
    reviewCount: 10,
  },
  {
    name: "Hot chocolate",
    description: "Rich cocoa with steamed milk and whipped cream.",
    duration: 10,
    price: "4.50",
    category: "Beverages",
  },
  {
    name: "Lemon iced tea",
    description: "Cold-brewed black tea with fresh lemon.",
    duration: 5,
    price: "4.25",
    category: "Beverages",
  },
  {
    name: "Sparkling water",
    description: "Chilled still or sparkling, citrus optional.",
    duration: 3,
    price: "3.00",
    category: "Beverages",
  },
  {
    name: "Turmeric golden milk",
    description: "Spiced turmeric latte with honey and oat milk.",
    duration: 12,
    price: "5.50",
    category: "Beverages",
  },
  {
    name: "Hibiscus refresher",
    description: "Tart hibiscus tea over ice with mint.",
    duration: 5,
    price: "4.75",
    category: "Beverages",
  },
  {
    name: "Nitro cold brew",
    description: "Nitrogen-infused cold brew, creamy finish.",
    duration: 5,
    price: "6.25",
    category: "Beverages",
    averageRating: 4.75,
    reviewCount: 13,
  },
  {
    name: "Rose latte",
    description: "Espresso with rose syrup and steamed milk.",
    duration: 12,
    price: "6.00",
    category: "Beverages",
  },
  {
    name: "Lunch combo",
    description: "Soup, sandwich, and drink.",
    duration: 30,
    price: "14.00",
    category: "Food",
    averageRating: 4.8,
    reviewCount: 18,
  },
  {
    name: "Avocado toast",
    description: "Sourdough, smashed avo, chili flakes, lemon.",
    duration: 15,
    price: "11.50",
    category: "Food",
    averageRating: 4.7,
    reviewCount: 14,
  },
  {
    name: "Granola bowl",
    description: "House granola, yogurt, seasonal fruit, honey.",
    duration: 10,
    price: "9.50",
    category: "Food",
  },
  {
    name: "Croissant & coffee",
    description: "Butter croissant with any espresso drink.",
    duration: 15,
    price: "8.50",
    category: "Food",
  },
  {
    name: "Afternoon pastry plate",
    description: "Chef selection of two pastries to share.",
    duration: 10,
    price: "12.00",
    category: "Food",
  },
  {
    name: "Brewing masterclass",
    description: "Private session with our head barista.",
    duration: 90,
    price: "85.00",
    category: "Bookings",
    averageRating: 5,
    reviewCount: 22,
  },
  {
    name: "Cafe setup consult",
    description: "Equipment layout and workflow for new cafes.",
    duration: 120,
    price: "120.00",
    category: "Consulting",
  },
  {
    name: "Private cupping session",
    description: "Guided tasting of four seasonal lots.",
    duration: 60,
    price: "45.00",
    category: "Bookings",
  },
  {
    name: "Latte art workshop",
    description: "Small group, milk texturing and pouring basics.",
    duration: 75,
    price: "55.00",
    category: "Bookings",
  },
  {
    name: "Office catering tasting",
    description: "On-site sampling for teams of 8–20.",
    duration: 90,
    price: "150.00",
    category: "Events",
  },
];

export const DEMO_CAFE_GOODS: DemoCafeGoodSeed[] = [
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
];
