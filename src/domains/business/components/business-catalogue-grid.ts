import { cn } from "@/shared/lib/utils";

/** Max width for marketplace-style catalogue tiles (+10% vs 256px WB baseline). */
export const CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX = 282;

/** Marketplace-style catalogue card footprint (public business page + editor). */
export const BUSINESS_CATALOGUE_CARD_WIDTH_PX = 231;
export const BUSINESS_CATALOGUE_CARD_HEIGHT_PX = 451;
/** Image band height — majority of the card for stronger product photography. */
export const BUSINESS_CATALOGUE_CARD_IMAGE_HEIGHT_PX = 339;

/** Portrait image band on grid cards — Wildberries tile band (~231×339 at 241px column). */
export const BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS = "aspect-[3/4.4]";

/** Widescreen hero — legacy / education previews (not catalogue quick-view). */
export const BUSINESS_CATALOGUE_WIDESCREEN_HERO_ASPECT_CLASS = "aspect-video";

/** Portfolio gallery tiles — same portrait band as catalogue cards. */
export const BUSINESS_PORTFOLIO_IMAGE_ASPECT_CLASS =
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS;

/** Portfolio click-preview lightbox — larger than a grid thumb, capped below viewport. */
export const BUSINESS_PORTFOLIO_LIGHTBOX_MAX_WIDTH_PX = 440;
export const BUSINESS_PORTFOLIO_LIGHTBOX_MAX_WIDTH_SM_PX = 500;

export const BUSINESS_PORTFOLIO_LIGHTBOX_DIALOG_CLASS =
  "w-[min(calc(100vw-2rem),440px)] max-w-[440px] sm:w-[min(calc(100vw-2rem),500px)] sm:max-w-[500px]";

/** Portfolio single-image lightbox — same portrait band as catalogue cards. */
export const BUSINESS_PORTFOLIO_LIGHTBOX_IMAGE_SHELL_CLASS = cn(
  "relative isolate w-full min-w-0 overflow-hidden bg-muted/30 max-h-[min(82vh,40rem)]",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
);

/** Pixel height for a catalogue image band at `widthPx` (matches CARD_WIDTH × CARD_IMAGE_HEIGHT). */
export function businessCatalogueCardImageHeightPx(widthPx: number): number {
  return Math.round(
    (widthPx * BUSINESS_CATALOGUE_CARD_IMAGE_HEIGHT_PX) /
      BUSINESS_CATALOGUE_CARD_WIDTH_PX,
  );
}

export const BUSINESS_CATALOGUE_CARD_SIZE_CLASS =
  "mx-auto flex h-auto w-full max-w-[282px] min-h-0 flex-col overflow-hidden";
export const BUSINESS_CATALOGUE_CARD_IMAGE_CLASS = cn(
  "relative isolate w-full shrink-0 overflow-hidden bg-muted/30",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
);

export const BUSINESS_PORTFOLIO_GRID_CELL_CLASS = cn(
  "relative isolate w-full overflow-hidden",
  BUSINESS_PORTFOLIO_IMAGE_ASPECT_CLASS,
);

/** Visit/portfolio preview — same portrait band as catalogue cards, four per row. */
export const BUSINESS_PORTFOLIO_PREVIEW_IMAGE_ASPECT_CLASS =
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS;

export const BUSINESS_PORTFOLIO_PREVIEW_GRID_CELL_CLASS = cn(
  "relative isolate w-full overflow-hidden",
  BUSINESS_PORTFOLIO_PREVIEW_IMAGE_ASPECT_CLASS,
);

export const BUSINESS_PORTFOLIO_PREVIEW_GRID_CLASS =
  "grid w-full grid-cols-2 gap-2 min-[480px]:grid-cols-4 min-[1220px]:gap-3";
/** Card text block — extra room below price/title (≈50% more bottom than symmetric p-2.5 / p-3). */
const BUSINESS_CATALOGUE_CARD_BODY_PADDING_CLASS =
  "px-2.5 pt-2.5 pb-4 min-[375px]:px-3 min-[375px]:pt-3 min-[375px]:pb-[1.125rem]";

export const BUSINESS_CATALOGUE_CARD_BODY_CLASS = cn(
  "flex min-h-0 shrink-0 flex-col justify-start gap-1.5 xl:gap-2",
  BUSINESS_CATALOGUE_CARD_BODY_PADDING_CLASS,
);

/** Title line on marketplace catalogue cards (grid + add tile). */
export const BUSINESS_CATALOGUE_CARD_TITLE_CLASS =
  "line-clamp-1 text-sm font-semibold leading-snug text-foreground xl:text-base";

/** Detail dialog hero image — same width as marketplace catalogue card. */
export const BUSINESS_CATALOGUE_DETAIL_MAIN_IMAGE_WIDTH_CLASS =
  "w-[210px] min-w-[210px] shrink-0";

/** Detail gallery thumb — fixed square (must not use w-full / aspect-square). */
export const BUSINESS_CATALOGUE_DETAIL_THUMB_SIZE_CLASS =
  "h-9 w-9 shrink-0 sm:h-10 sm:w-10";

/** Vertical thumb rail beside the hero image. */
export const BUSINESS_CATALOGUE_DETAIL_THUMB_RAIL_CLASS =
  "flex w-9 min-w-9 max-w-9 shrink-0 flex-col flex-nowrap gap-1 sm:w-10 sm:min-w-10 sm:max-w-10";

/**
 * Hero height matched to thumb stack (precomputed rem — avoids calc(*) Tailwind scan gaps).
 * 1×36 + 0×4 = 36 … 6×36 + 5×4 = 236px (sm: 6×40 + 5×4 = 260px).
 */
export const BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS = {
  1: "h-9 sm:h-10",
  2: "h-[4.75rem] sm:h-[5.25rem]",
  3: "h-[7.25rem] sm:h-[8rem]",
  4: "h-[9.75rem] sm:h-[10.75rem]",
  5: "h-[12.25rem] sm:h-[13.5rem]",
  6: "h-[14.75rem] sm:h-[16.25rem]",
} as const;

export function businessCatalogueDetailThumbStackHeightClass(
  thumbCount: number,
): string {
  switch (Math.max(1, Math.min(thumbCount, 6))) {
    case 1:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[1];
    case 2:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[2];
    case 3:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[3];
    case 4:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[4];
    case 5:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[5];
    default:
      return BUSINESS_CATALOGUE_DETAIL_THUMB_STACK_HEIGHT_CLASS[6];
  }
}

/** Detail gallery — pixel layout (inline styles; do not rely on Tailwind height utilities). */
export const BUSINESS_CATALOGUE_DETAIL_THUMB_PX = 36;
export const BUSINESS_CATALOGUE_DETAIL_THUMB_GAP_PX = 4;
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_GAP_PX = 12;
/** Detail dialog/page hero — portrait footprint (208×234). */
export const BUSINESS_CATALOGUE_DETAIL_HERO_WIDTH_PX = 208;
export const BUSINESS_CATALOGUE_DETAIL_HERO_HEIGHT_PX = 234;
/** @deprecated Use portrait hero constants above. */
export const BUSINESS_CATALOGUE_DETAIL_SINGLE_HERO_HEIGHT_PX =
  BUSINESS_CATALOGUE_DETAIL_HERO_HEIGHT_PX;

/** Hero height aligned to vertical thumb stack (1–6 thumbs). */
export function businessCatalogueDetailHeroHeightPx(thumbCount: number): number {
  const count = Math.max(1, Math.min(thumbCount, 6));
  return (
    count * BUSINESS_CATALOGUE_DETAIL_THUMB_PX +
    (count - 1) * BUSINESS_CATALOGUE_DETAIL_THUMB_GAP_PX
  );
}

/** Detail gallery — vertical thumb rail (left) + portrait hero (right). */
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_CLASS =
  "mx-auto flex w-fit max-w-full flex-row items-start gap-3 overflow-hidden";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_SINGLE_CLASS =
  "mx-auto flex w-fit max-w-full justify-center overflow-hidden";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_CLASS = cn(
  "relative w-[min(100%,280px)] min-w-[210px] max-w-[280px] shrink-0 overflow-hidden rounded-xl border border-brand-border bg-muted/30",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
);
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_IMG_CLASS =
  "absolute inset-0 block h-full w-full object-cover";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_RAIL_CLASS =
  "flex w-9 min-w-9 max-w-9 shrink-0 flex-col flex-nowrap gap-1 overflow-hidden";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_CLASS =
  "relative block size-9 shrink-0 overflow-hidden rounded-md border border-brand-border bg-muted p-0 transition-[border-color,box-shadow] duration-200 hover:border-brand-muted";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_ACTIVE_CLASS =
  "border-brand-text shadow-sm";
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_MORE_CLASS =
  "pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-semibold text-white";

/** Marketplace-style quick view — hero matches catalogue card language per kind. */
export const BUSINESS_CATALOGUE_QUICK_VIEW_GALLERY_ROOT_CLASS =
  "flex w-full min-w-0 max-w-[min(100%,360px)] flex-col gap-3 sm:max-w-none";
export const BUSINESS_CATALOGUE_QUICK_VIEW_THUMB_RAIL_CLASS =
  "flex min-w-0 gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:thin]";

const BUSINESS_CATALOGUE_QUICK_VIEW_HERO_BASE_CLASS =
  "relative w-full shrink-0 overflow-hidden bg-muted/30";

/** Quick view — same portrait band as catalogue grid cards (services + products). */
export const BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS = cn(
  BUSINESS_CATALOGUE_QUICK_VIEW_HERO_BASE_CLASS,
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
  "max-h-[min(520px,58vh)] rounded-lg",
);

/** @deprecated Use BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS. */
export const BUSINESS_CATALOGUE_QUICK_VIEW_SERVICE_HERO_CLASS =
  BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS;

/** Products — Wildberries-style full-height hero in the left panel. */
export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_GALLERY_ROOT_CLASS =
  "flex h-full min-h-[min(360px,45vh)] w-full min-w-0 flex-col sm:min-h-0";

/** Catalogue item quick-view dialog max width (80% of legacy 1040px). */
export const BUSINESS_CATALOGUE_ITEM_DIALOG_MAX_WIDTH_PX = 832;

export const BUSINESS_CATALOGUE_ITEM_DIALOG_WIDTH_CLASS =
  "!w-[min(832px,calc(100vw-1rem))] !max-w-[min(832px,calc(100vw-1rem))] sm:!w-[min(832px,calc(100vw-1.5rem))] sm:!max-w-[min(832px,calc(100vw-1.5rem))]";

/** Product quick-view — corner radii (between `rounded-3xl` and prior extra-large tokens). */
export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_SHELL_RADIUS_CLASS =
  "rounded-[1.6rem]";

/** Product quick-view — cap height; body grows with portrait image + details. */
export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_HEIGHT_CLASS =
  "w-full max-h-[min(92vh,calc(100vh-1rem))]";

export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_LAYOUT_CLASS =
  "grid h-full w-full min-h-0 grid-cols-1 grid-rows-[auto_auto] gap-0 sm:grid-cols-2 sm:grid-rows-1 sm:items-stretch";

/** Product quick-view — left column (portrait hero; horizontal inset only on small screens). */
export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_COLUMN_CLASS = cn(
  "relative flex h-full w-full min-w-0 flex-col overflow-hidden",
  "max-sm:px-3 max-sm:pt-3",
  "sm:pl-0 sm:pr-2.5",
);

/** Image — catalogue portrait band; flush left on desktop, inner edge rounded toward details. */
export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_SHELL_CLASS = cn(
  "relative w-full shrink-0 overflow-hidden bg-muted",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
  "max-h-[min(520px,58vh)] max-sm:rounded-[1.6rem]",
  "sm:rounded-none sm:rounded-r-[1.6rem]",
);

/** Product quick-view dialog — details column (outer right corners match modal). */
export const BUSINESS_CATALOGUE_PRODUCT_DIALOG_DETAILS_SHELL_CLASS = cn(
  "flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background p-3 max-sm:px-3 sm:max-h-[min(92vh,calc(100vh-1rem))] sm:p-5",
  "max-sm:mx-3 max-sm:mb-3 max-sm:rounded-[1.6rem]",
  "sm:rounded-none sm:rounded-tr-[1.6rem] sm:rounded-br-[1.6rem]",
);

export function businessCatalogueQuickViewProductHeroClass(): string {
  return "absolute inset-0 overflow-hidden";
}

export function businessCatalogueQuickViewProductHeroImgClass(): string {
  return "absolute inset-0 block size-full object-cover object-center";
}

export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_RAIL_CLASS =
  "pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center gap-2 px-3 pb-3 pt-10 bg-gradient-to-t from-black/45 to-transparent";

export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_CLASS = cn(
  BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_CLASS,
  "pointer-events-auto size-12 shrink-0 rounded-lg border-white/70 shadow-md sm:size-[3.25rem]",
);

export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_ACTIVE_CLASS =
  "border-white shadow-[0_0_0_2px_hsl(var(--background))]";

/** @deprecated Use BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS — product dialog uses full-bleed hero. */
export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_HERO_CLASS =
  BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS;

export const BUSINESS_CATALOGUE_QUICK_VIEW_SERVICE_HERO_IMG_CLASS =
  "absolute inset-0 block h-full w-full object-cover";
export const BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_HERO_IMG_CLASS =
  "block h-full w-full object-cover object-center";

export function businessCatalogueQuickViewHeroClass(
  _kind: "service" | "product",
): string {
  return BUSINESS_CATALOGUE_QUICK_VIEW_HERO_CLASS;
}

export function businessCatalogueQuickViewHeroImgClass(
  _kind: "service" | "product",
): string {
  return BUSINESS_CATALOGUE_QUICK_VIEW_SERVICE_HERO_IMG_CLASS;
}

/** @deprecated Use businessCatalogueQuickViewHeroImgClass. */
export const BUSINESS_CATALOGUE_QUICK_VIEW_HERO_IMG_CLASS =
  BUSINESS_CATALOGUE_QUICK_VIEW_SERVICE_HERO_IMG_CLASS;

/** Detail gallery row — thumb rail + hero, never wraps horizontally. */
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_CLASS =
  "mx-auto max-w-full overflow-x-clip";

/** @deprecated Narrow dialog-style card — item pages use BUSINESS_CATALOGUE_ITEM_PAGE_SHELL_CLASS. */
export const BUSINESS_CATALOGUE_PAGE_DETAIL_CARD_CLASS =
  "business-card w-[min(470px,calc(100vw-1rem))] min-w-0 max-w-[min(470px,calc(100vw-1rem))] overflow-hidden rounded-2xl border-brand-border sm:w-[min(470px,calc(100vw-1.5rem))] sm:max-w-[min(470px,calc(100vw-1.5rem))]";

/** Public item detail page — full storefront width, two-column on large screens. */
export const BUSINESS_CATALOGUE_ITEM_PAGE_SHELL_CLASS =
  "w-full min-w-0 max-w-[var(--app-max-width,1920px)] mx-auto py-6 sm:py-8";

/** Item detail hero width — same aspect as cards, larger than grid tiles (282px). */
export const BUSINESS_CATALOGUE_ITEM_PAGE_IMAGE_MAX_PX = 336;

export const BUSINESS_CATALOGUE_ITEM_PAGE_IMAGE_MAX_CLASS =
  "max-w-[min(100%,336px)] min-[480px]:max-w-[min(100%,384px)]";

export const BUSINESS_CATALOGUE_ITEM_PAGE_LAYOUT_CLASS =
  "grid min-w-0 gap-6 lg:grid-cols-[minmax(0,336px)_minmax(0,1fr)] min-[480px]:lg:grid-cols-[minmax(0,384px)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:gap-10";

export const BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_COLUMN_CLASS = cn(
  "min-w-0 w-full mx-auto lg:mx-0",
  BUSINESS_CATALOGUE_ITEM_PAGE_IMAGE_MAX_CLASS,
);

export const BUSINESS_CATALOGUE_ITEM_PAGE_DETAILS_CARD_CLASS =
  "business-card flex min-w-0 flex-col gap-5 p-4 min-[375px]:p-5 sm:p-6 lg:sticky lg:top-20";

export const BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_ROOT_CLASS = cn(
  "flex w-full min-w-0 flex-col gap-3",
  BUSINESS_CATALOGUE_ITEM_PAGE_IMAGE_MAX_CLASS,
);

export const BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_RAIL_CLASS =
  "flex min-w-0 gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:thin]";

export const BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_CLASS =
  "relative block size-16 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-muted p-0 transition-[border-color,box-shadow] duration-200 hover:border-brand-muted sm:size-[4.5rem]";

export const BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_ACTIVE_CLASS =
  "border-brand-text ring-2 ring-brand-text/20 ring-offset-2 ring-offset-background";

export const BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_MORE_CLASS =
  "pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-black tabular-nums text-white sm:text-xl";

/** Item page hero — same portrait band as home / storefront catalogue cards. */
export const BUSINESS_CATALOGUE_ITEM_PAGE_HERO_CLASS = cn(
  "relative isolate w-full shrink-0 overflow-hidden rounded-2xl border border-border/60 bg-muted/30",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
);

export function businessCatalogueItemPageHeroClass(): string {
  return BUSINESS_CATALOGUE_ITEM_PAGE_HERO_CLASS;
}

export const BUSINESS_CATALOGUE_ITEM_PAGE_HERO_IMG_CLASS =
  "absolute inset-0 block h-full w-full object-cover";

/** Wildberries-style column steps — 1→5 cols by viewport (shared storefront + home items). */
const CATALOG_MARKETPLACE_ITEM_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 list-none items-start gap-2.5 m-0 p-0 min-[375px]:gap-3 md:gap-4 grid-cols-1 catalog-2col:grid-cols-2 catalog-3col:grid-cols-3 catalog-4col:grid-cols-4 catalog-5col:grid-cols-5";

/** Shared responsive grid for business catalogue cards (public + editor). */
export const BUSINESS_CATALOGUE_GRID_CLASS = CATALOG_MARKETPLACE_ITEM_GRID_CLASS;

/** Home catalog “Pages” — fixed image ratio + fixed body height → uniform cards. */
export const CATALOG_SEARCH_PAGE_CARD_WIDTH_PX = 346;
export const CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS =
  "flex w-full flex-col overflow-hidden";
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT =
  "aspect-[3/2]" as const;
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS =
  "relative aspect-[3/2] w-full shrink-0 overflow-hidden rounded-b-xl bg-muted/30";
export const CATALOG_SEARCH_PAGE_BODY_CLASS =
  "flex shrink-0 flex-col justify-start gap-1 overflow-hidden px-2.5 pb-2 pt-2 min-[375px]:px-3";
export const CATALOG_SEARCH_PAGE_TITLE_CLASS =
  "min-w-0 line-clamp-1 text-base font-semibold leading-snug text-foreground";
export const CATALOG_SEARCH_PAGE_META_CLASS = "text-sm leading-5";
export const CATALOG_SEARCH_PAGE_FOOTER_CLASS =
  "line-clamp-1 text-sm text-muted-foreground";

/** Home catalog Services/Products — marketplace-style portrait image band. */
export const CATALOG_SEARCH_ITEM_CARD_WIDTH_PX = CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX;

export const CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS =
  "mx-auto flex h-auto w-full max-w-[282px] min-h-0 flex-col overflow-hidden";
export const CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS = cn(
  "relative isolate w-full shrink-0 overflow-hidden bg-muted/30",
  BUSINESS_CATALOGUE_CARD_IMAGE_ASPECT_CLASS,
);
export const CATALOG_SEARCH_ITEM_CARD_BODY_CLASS = cn(
  "flex min-h-0 shrink-0 flex-col justify-start gap-1.5 xl:gap-2",
  BUSINESS_CATALOGUE_CARD_BODY_PADDING_CLASS,
);

/** 1 col ≤420 · 2 cols 421–647 · 3 cols 648–879 · 4 cols 880–1439 · 5 cols ≥1440. */
export const CATALOG_SEARCH_ITEM_GRID_CLASS = CATALOG_MARKETPLACE_ITEM_GRID_CLASS;

/** Pages — 1 col <560px · 2 cols 560–879 · 3 cols 880–1439 · 4 from 1440px. */
export const CATALOG_SEARCH_BUSINESS_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 list-none gap-2.5 m-0 p-0 min-[375px]:gap-3 md:gap-4 grid-cols-1 min-[560px]:grid-cols-2 catalog-4col:grid-cols-3 catalog-page-4col:grid-cols-4 catalog-page-5col:grid-cols-5";

/** Grid cell — stretch so cards in a row share one height. */
export const CATALOG_SEARCH_GRID_CELL_CLASS = "flex min-w-0 w-full flex-col";

/** Above-the-fold catalog cards that should eager-load (not lazy). */
export const CATALOG_LCP_PRIORITY_CARD_COUNT = 6;

/** Only the first card should use fetchPriority=high (single LCP candidate). */
export const CATALOG_LCP_FETCH_PRIORITY_INDEX = 0;
