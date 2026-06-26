/** Marketplace-style catalogue card footprint (public business page + editor). */
export const BUSINESS_CATALOGUE_CARD_WIDTH_PX = 210;
export const BUSINESS_CATALOGUE_CARD_HEIGHT_PX = 410;
/** Image band height — majority of the card for stronger product photography. */
export const BUSINESS_CATALOGUE_CARD_IMAGE_HEIGHT_PX = 280;

export const BUSINESS_CATALOGUE_CARD_SIZE_CLASS =
  "flex h-full w-full min-h-0 flex-col overflow-hidden";
export const BUSINESS_CATALOGUE_CARD_IMAGE_CLASS =
  "relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-t-2xl rounded-b-xl bg-muted/30";
export const BUSINESS_CATALOGUE_CARD_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col justify-start gap-1.5 p-2.5 min-[375px]:p-3 xl:gap-2";

/** Shared responsive grid for business catalogue cards (public + editor). */
export const BUSINESS_CATALOGUE_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 list-none justify-center gap-2.5 m-0 p-0 min-[375px]:gap-3 md:gap-4 grid-cols-[minmax(0,min(100%,16rem))] catalog-2col:grid-cols-2 catalog-2col:justify-stretch catalog-3col:grid-cols-3 catalog-4col:grid-cols-4 catalog-5col:grid-cols-5";

/** Home catalog “Pages” — fixed image ratio + fixed body height → uniform cards. */
export const CATALOG_SEARCH_PAGE_CARD_WIDTH_PX = 346;
export const CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS =
  "flex w-full flex-col overflow-hidden";
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT =
  "aspect-[7/5]" as const;
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS =
  "relative aspect-[7/5] w-full shrink-0 overflow-hidden rounded-b-xl bg-muted/30";
export const CATALOG_SEARCH_PAGE_BODY_CLASS =
  "flex h-[6.75rem] shrink-0 flex-col justify-start gap-1.5 overflow-hidden px-2.5 py-2 min-[375px]:px-3";
export const CATALOG_SEARCH_PAGE_FOOTER_CLASS =
  "line-clamp-1 text-sm text-muted-foreground";

/** Home catalog Services/Products — marketplace-style portrait image band. */
export const CATALOG_SEARCH_ITEM_CARD_WIDTH_PX = 256;

export const CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS =
  "flex h-full w-full min-h-0 flex-col overflow-hidden";
export const CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS =
  "relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-t-2xl rounded-b-xl bg-muted/30";
export const CATALOG_SEARCH_ITEM_CARD_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col justify-start gap-1.5 p-2.5 min-[375px]:p-3 xl:gap-2";

/** 1 col ≤420 · 2 cols 421–647 · 3 cols 648–879 · 4 cols 880–1439 · 5 cols ≥1440. */
export const CATALOG_SEARCH_ITEM_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 list-none justify-center gap-2.5 m-0 p-0 min-[375px]:gap-3 md:gap-4 grid-cols-[minmax(0,min(100%,16rem))] catalog-2col:grid-cols-2 catalog-2col:justify-stretch catalog-3col:grid-cols-3 catalog-4col:grid-cols-4 catalog-5col:grid-cols-5";

/** Pages — uniform gap + matching edge padding on all sides. */
export const CATALOG_SEARCH_BUSINESS_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 list-none gap-2.5 m-0 p-0 min-[375px]:gap-3 md:gap-4 grid-cols-1 catalog-2col:grid-cols-2 catalog-3col:grid-cols-3 catalog-page-4col:grid-cols-4 catalog-page-5col:grid-cols-5";

/** Grid cell — cards size themselves via aspect ratio; no row stretch. */
export const CATALOG_SEARCH_GRID_CELL_CLASS = "min-w-0";

/** Above-the-fold catalog cards that should eager-load (not lazy). */
export const CATALOG_LCP_PRIORITY_CARD_COUNT = 6;

/** Only the first card should use fetchPriority=high (single LCP candidate). */
export const CATALOG_LCP_FETCH_PRIORITY_INDEX = 0;
