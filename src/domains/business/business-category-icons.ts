import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Apple,
  Baby,
  Bed,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  Camera,
  Car,
  ChefHat,
  CircleDot,
  Code,
  Coffee,
  Croissant,
  Disc3,
  Droplets,
  Dumbbell,
  Eye,
  Flower2,
  Gift,
  GraduationCap,
  Hammer,
  Hand,
  HardHat,
  Heart,
  Home,
  Image,
  Languages,
  Laptop,
  Leaf,
  Megaphone,
  Monitor,
  MoreHorizontal,
  Music,
  Package,
  Paintbrush,
  Palette,
  PawPrint,
  PenTool,
  PersonStanding,
  Pill,
  Plane,
  Scale,
  Scissors,
  Shield,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  SprayCan,
  Stethoscope,
  Store,
  Thermometer,
  Trees,
  Truck,
  UtensilsCrossed,
  Wine,
  Wrench,
  Zap,
  Bug,
  Gem,
} from "lucide-react";

import {
  BUSINESS_CATEGORY_OTHER,
  DEFAULT_BUSINESS_CATEGORY,
} from "@/domains/business/business-categories";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  [DEFAULT_BUSINESS_CATEGORY]: Store,
  [BUSINESS_CATEGORY_OTHER]: MoreHorizontal,
  "Beauty & Salon": Sparkles,
  "Hair Salon": Scissors,
  Barber: Scissors,
  "Nails & Manicure": Hand,
  "Makeup & Lashes": Eye,
  "Spa & Wellness": Flower2,
  "Massage Therapy": Activity,
  "Tattoo & Piercing": PenTool,
  Restaurant: UtensilsCrossed,
  "Cafe & Coffee": Coffee,
  "Bakery & Pastry": Croissant,
  "Bar & Nightlife": Wine,
  "Food Truck": Truck,
  Catering: ChefHat,
  "Grocery & Market": ShoppingBasket,
  "Medical & Dental": Stethoscope,
  Pharmacy: Pill,
  "Fitness & Gym": Dumbbell,
  "Yoga & Pilates": PersonStanding,
  "Nutrition & Diet": Apple,
  "Mental Health & Therapy": Brain,
  "Veterinary & Pets": PawPrint,
  "Home Cleaning": SprayCan,
  Plumbing: Wrench,
  Electrical: Zap,
  HVAC: Thermometer,
  "Landscaping & Lawn": Trees,
  "Moving & Storage": Package,
  Handyman: Hammer,
  "Pest Control": Bug,
  "Painting & Decorating": Paintbrush,
  "Roofing & Construction": HardHat,
  "Auto Repair": Car,
  "Car Wash & Detailing": Droplets,
  "Tire & Oil Change": CircleDot,
  "Legal Services": Scale,
  "Accounting & Tax": Calculator,
  "Business Consulting": Briefcase,
  "Marketing & Design": Megaphone,
  "Photography & Video": Camera,
  "Real Estate": Building2,
  Insurance: Shield,
  "Translation & Interpretation": Languages,
  "Fashion & Apparel": Shirt,
  Jewelry: Gem,
  Electronics: Smartphone,
  "Furniture & Home": Sofa,
  "Gifts & Flowers": Gift,
  "Handmade & Crafts": Palette,
  "Art & Gallery": Image,
  "Books & Stationery": BookOpen,
  "Pet Supplies": PawPrint,
  "Tutoring & Education": GraduationCap,
  "Music Lessons": Music,
  "Dance Studio": PersonStanding,
  "Childcare & Kids Activities": Baby,
  "Event Planning": Calendar,
  "DJ & Entertainment": Disc3,
  "Wedding Services": Heart,
  "IT & Computer Repair": Laptop,
  "Web & Software": Code,
  "Hotel & Lodging": Bed,
  "Travel Agency": Plane,
};

/** Keyword fallbacks for custom / legacy category strings. */
const CATEGORY_KEYWORD_ICONS: ReadonlyArray<{
  test: RegExp;
  icon: LucideIcon;
}> = [
  { test: /beauty|salon|spa|nail|lash|makeup/i, icon: Sparkles },
  { test: /food|restaurant|cafe|coffee|bakery|bar|cater|grocery|market/i, icon: UtensilsCrossed },
  { test: /health|medical|dental|pharm|therapy|fitness|gym|yoga|nutrition/i, icon: Leaf },
  { test: /auto|car|tire|wash|detailing/i, icon: Car },
  { test: /home|clean|plumb|electric|hvac|landscape|moving|handyman|pest|paint|roof|construct/i, icon: Home },
  { test: /legal|account|tax|consult|insurance|real estate/i, icon: Briefcase },
  { test: /photo|video|market|design/i, icon: Camera },
  { test: /fashion|jewelry|electronics|furniture|gift|craft|art|book|stationery/i, icon: Shirt },
  { test: /pet|vet/i, icon: PawPrint },
  { test: /tutor|education|music|dance|child|kid/i, icon: GraduationCap },
  { test: /event|wedding|dj|entertain/i, icon: Calendar },
  { test: /it|computer|web|software/i, icon: Monitor },
  { test: /hotel|travel|lodg/i, icon: Plane },
];

const CATEGORY_COLOR_CLASS_MAP: Record<string, string> = {
  [DEFAULT_BUSINESS_CATEGORY]: "text-blue-500 dark:text-blue-400",
  [BUSINESS_CATEGORY_OTHER]: "text-slate-500 dark:text-slate-400",
};

/** Color fallbacks keep category icons readable and distinguishable in dropdowns. */
const CATEGORY_KEYWORD_COLORS: ReadonlyArray<{
  test: RegExp;
  className: string;
}> = [
  { test: /beauty|salon|spa|nail|lash|makeup|tattoo/i, className: "text-pink-500 dark:text-pink-400" },
  { test: /food|restaurant|cafe|coffee|bakery|bar|cater|grocery|market/i, className: "text-amber-500 dark:text-amber-400" },
  { test: /health|medical|dental|pharm|therapy|fitness|gym|yoga|nutrition/i, className: "text-emerald-500 dark:text-emerald-400" },
  { test: /auto|car|tire|wash|detailing/i, className: "text-sky-500 dark:text-sky-400" },
  { test: /home|clean|plumb|electric|hvac|landscape|moving|handyman|pest|paint|roof|construct/i, className: "text-orange-500 dark:text-orange-400" },
  { test: /legal|account|tax|consult|insurance|real estate/i, className: "text-violet-500 dark:text-violet-400" },
  { test: /photo|video|market|design/i, className: "text-rose-500 dark:text-rose-400" },
  { test: /fashion|jewelry|electronics|furniture|gift|craft|art|book|stationery/i, className: "text-fuchsia-500 dark:text-fuchsia-400" },
  { test: /pet|vet/i, className: "text-lime-500 dark:text-lime-400" },
  { test: /tutor|education|music|dance|child|kid/i, className: "text-indigo-500 dark:text-indigo-400" },
  { test: /event|wedding|dj|entertain/i, className: "text-red-500 dark:text-red-400" },
  { test: /it|computer|web|software/i, className: "text-cyan-500 dark:text-cyan-400" },
  { test: /hotel|travel|lodg/i, className: "text-teal-500 dark:text-teal-400" },
];

export function getBusinessCategoryIcon(
  category: string,
  options?: Readonly<{ allValue?: string }>,
): LucideIcon | undefined {
  const trimmed = category.trim();
  if (!trimmed) return Store;

  if (options?.allValue !== undefined && trimmed === options.allValue) {
    return undefined;
  }

  const exact = CATEGORY_ICON_MAP[trimmed];
  if (exact) return exact;

  for (const { test, icon } of CATEGORY_KEYWORD_ICONS) {
    if (test.test(trimmed)) return icon;
  }

  return Store;
}

export function getBusinessCategoryIconClassName(
  category: string,
  options?: Readonly<{ allValue?: string }>,
): string {
  const trimmed = category.trim();
  if (!trimmed) return "text-blue-500 dark:text-blue-400";

  if (options?.allValue !== undefined && trimmed === options.allValue) {
    return "text-muted-foreground";
  }

  const exact = CATEGORY_COLOR_CLASS_MAP[trimmed];
  if (exact) return exact;

  for (const { test, className } of CATEGORY_KEYWORD_COLORS) {
    if (test.test(trimmed)) return className;
  }

  return "text-blue-500 dark:text-blue-400";
}
