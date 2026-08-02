import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  Calendar,
  Camera,
  Car,
  ClipboardList,
  Dumbbell,
  Flower2,
  Gem,
  GraduationCap,
  Home,
  Leaf,
  Monitor,
  MoreHorizontal,
  Palette,
  PawPrint,
  Plane,
  Sparkles,
  Store,
  UtensilsCrossed,
  Shirt,
} from "lucide-react";

import {
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_OTHER,
  DEFAULT_BUSINESS_CATEGORY,
} from "@/domains/business/business-category-presets";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  [DEFAULT_BUSINESS_CATEGORY]: Store,
  [BUSINESS_CATEGORY_OTHER]: MoreHorizontal,
  [BUSINESS_CATEGORY_BEAUTY]: Sparkles,
  [BUSINESS_CATEGORY_SPA_COSMETOLOGY]: Leaf,
  [BUSINESS_CATEGORY_FITNESS]: Dumbbell,
  [BUSINESS_CATEGORY_CONSULTATIONS]: ClipboardList,
  [BUSINESS_CATEGORY_HANDMADE]: Palette,
  [BUSINESS_CATEGORY_FLOWERS]: Flower2,
  [BUSINESS_CATEGORY_JEWELRY]: Gem,
  [BUSINESS_CATEGORY_EVENTS]: Calendar,
  [BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO]: Camera,
};

/** Keyword fallbacks for custom / legacy category strings. */
const CATEGORY_KEYWORD_ICONS: ReadonlyArray<{
  test: RegExp;
  icon: LucideIcon;
}> = [
  { test: /beauty|salon|nail|lash|makeup|brow|hair|barber|tattoo/i, icon: Sparkles },
  { test: /spa|cosmetolog|пилинг|чистк|карбокс/i, icon: Leaf },
  { test: /candle|свеч|handmade|craft|author|ремесл/i, icon: Palette },
  { test: /flower|florist|букет|цвет/i, icon: Flower2 },
  { test: /jewelry|jewel|украшен|ювелир/i, icon: Gem },
  { test: /food|restaurant|cafe|coffee|bakery|bar|cater|grocery|market/i, icon: UtensilsCrossed },
  { test: /health|medical|dental|pharm|therapy|fitness|gym|yoga|nutrition/i, icon: Leaf },
  { test: /auto|car|tire|wash|detailing/i, icon: Car },
  { test: /home|clean|plumb|electric|hvac|landscape|moving|handyman|pest|paint|roof|construct/i, icon: Home },
  { test: /legal|account|tax|consult|insurance|real estate/i, icon: Briefcase },
  { test: /photo|video|market|design/i, icon: Camera },
  { test: /fashion|electronics|furniture|gift|craft|art|book|stationery/i, icon: Shirt },
  { test: /pet|vet/i, icon: PawPrint },
  { test: /tutor|education|music|dance|child|kid/i, icon: GraduationCap },
  { test: /event|wedding|dj|entertain/i, icon: Calendar },
  { test: /it|computer|web|software/i, icon: Monitor },
  { test: /hotel|travel|lodg/i, icon: Plane },
];

const CATEGORY_COLOR_CLASS_MAP: Record<string, string> = {
  [DEFAULT_BUSINESS_CATEGORY]: "text-blue-500 dark:text-blue-400",
  [BUSINESS_CATEGORY_OTHER]: "text-slate-500 dark:text-slate-400",
  [BUSINESS_CATEGORY_BEAUTY]: "text-pink-500 dark:text-pink-400",
  [BUSINESS_CATEGORY_SPA_COSMETOLOGY]: "text-emerald-500 dark:text-emerald-400",
  [BUSINESS_CATEGORY_FITNESS]: "text-lime-500 dark:text-lime-400",
  [BUSINESS_CATEGORY_CONSULTATIONS]: "text-violet-500 dark:text-violet-400",
  [BUSINESS_CATEGORY_HANDMADE]: "text-fuchsia-500 dark:text-fuchsia-400",
  [BUSINESS_CATEGORY_FLOWERS]: "text-pink-500 dark:text-pink-400",
  [BUSINESS_CATEGORY_JEWELRY]: "text-amber-500 dark:text-amber-400",
  [BUSINESS_CATEGORY_EVENTS]: "text-red-500 dark:text-red-400",
  [BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO]: "text-rose-500 dark:text-rose-400",
};

/** Color fallbacks keep category icons readable and distinguishable in dropdowns. */
const CATEGORY_KEYWORD_COLORS: ReadonlyArray<{
  test: RegExp;
  className: string;
}> = [
  { test: /beauty|salon|nail|lash|makeup|tattoo|brow|hair|barber/i, className: "text-pink-500 dark:text-pink-400" },
  { test: /spa|cosmetolog|пилинг|чистк|карбокс/i, className: "text-emerald-500 dark:text-emerald-400" },
  { test: /candle|свеч|handmade|craft|author|ремесл/i, className: "text-fuchsia-500 dark:text-fuchsia-400" },
  { test: /flower|florist|букет|цвет/i, className: "text-pink-500 dark:text-pink-400" },
  { test: /jewelry|jewel|украшен|ювелир/i, className: "text-amber-500 dark:text-amber-400" },
  { test: /food|restaurant|cafe|coffee|bakery|bar|cater|grocery|market/i, className: "text-amber-500 dark:text-amber-400" },
  { test: /health|medical|dental|pharm|therapy|fitness|gym|yoga|nutrition/i, className: "text-emerald-500 dark:text-emerald-400" },
  { test: /auto|car|tire|wash|detailing/i, className: "text-sky-500 dark:text-sky-400" },
  { test: /home|clean|plumb|electric|hvac|landscape|moving|handyman|pest|paint|roof|construct/i, className: "text-orange-500 dark:text-orange-400" },
  { test: /legal|account|tax|consult|insurance|real estate/i, className: "text-violet-500 dark:text-violet-400" },
  { test: /photo|video|market|design/i, className: "text-rose-500 dark:text-rose-400" },
  { test: /fashion|electronics|furniture|art|book|stationery/i, className: "text-fuchsia-500 dark:text-fuchsia-400" },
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
