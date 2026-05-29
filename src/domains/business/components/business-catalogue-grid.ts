/** Fixed catalogue card footprint (public business page + editor). */
export const BUSINESS_CATALOGUE_CARD_WIDTH_PX = 210;
export const BUSINESS_CATALOGUE_CARD_HEIGHT_PX = 410;
/** Image band height — majority of the card for stronger product photography. */
export const BUSINESS_CATALOGUE_CARD_IMAGE_HEIGHT_PX = 280;

export const BUSINESS_CATALOGUE_CARD_HEIGHT_CLASS = "h-[410px]";
export const BUSINESS_CATALOGUE_CARD_SIZE_CLASS = "h-[410px] w-full";
export const BUSINESS_CATALOGUE_CARD_IMAGE_CLASS = "h-[280px]";

/** Shared responsive grid for business catalogue cards (public + editor). */
export const BUSINESS_CATALOGUE_GRID_CLASS =
  "scroll-mt-20 grid w-full gap-4 [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))]";

/** Home catalog “Pages” — ~260×330 design size; scales with column width. */
export const CATALOG_SEARCH_PAGE_CARD_WIDTH_PX = 260;
export const CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS = "aspect-[26/33] w-full";
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS =
  "relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30";
export const CATALOG_SEARCH_PAGE_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-1 p-3 xl:gap-1.5 xl:p-4";

/** Home catalog Services/Products — 250×460 proportional cards. */
export const CATALOG_SEARCH_ITEM_CARD_WIDTH_PX = 250;
export const CATALOG_SEARCH_ITEM_CARD_HEIGHT_PX = 460;

export const CATALOG_SEARCH_ITEM_CARD_ASPECT_CLASS = "aspect-[25/46] w-full";
export const CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS =
  "relative aspect-[25/33] w-full shrink-0 overflow-hidden bg-muted/30";
export const CATALOG_SEARCH_ITEM_CARD_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-1 p-3 xl:gap-1.5 xl:p-4";

/** 1 col ≤420 · 2 cols 421–647 · 3 cols 648–879 · 4 cols 880–1439 · 5 cols ≥1440. */
export const CATALOG_SEARCH_ITEM_GRID_CLASS =
  "scroll-mt-20 grid w-full gap-3 grid-cols-1 catalog-2col:grid-cols-2 catalog-3col:grid-cols-3 catalog-4col:grid-cols-4 catalog-5col:grid-cols-5";

/** Pages use the same grid — cards fill each column and scale proportionally. */
export const CATALOG_SEARCH_BUSINESS_GRID_CLASS = CATALOG_SEARCH_ITEM_GRID_CLASS;

/** Grid cell wrapper — child cards use w-full to fill the track. */
export const CATALOG_SEARCH_GRID_CELL_CLASS = "min-w-0";
