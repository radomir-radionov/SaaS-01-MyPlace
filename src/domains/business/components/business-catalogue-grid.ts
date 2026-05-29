/** Fixed catalogue card footprint (public business page + editor). */
export const BUSINESS_CATALOGUE_CARD_WIDTH_PX = 210;
export const BUSINESS_CATALOGUE_CARD_HEIGHT_PX = 410;
/** Image band height — majority of the card for stronger product photography. */
export const BUSINESS_CATALOGUE_CARD_IMAGE_HEIGHT_PX = 280;

export const BUSINESS_CATALOGUE_CARD_SIZE_CLASS =
  "flex min-h-[420px] w-full flex-col overflow-hidden";
export const BUSINESS_CATALOGUE_CARD_IMAGE_CLASS =
  "relative aspect-[25/33] w-full shrink-0 overflow-hidden rounded-b-xl bg-muted/30";
export const BUSINESS_CATALOGUE_CARD_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-1.5 p-3 xl:gap-2";

/** Shared responsive grid for business catalogue cards (public + editor). */
export const BUSINESS_CATALOGUE_GRID_CLASS =
  "scroll-mt-20 grid w-full gap-4 [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))]";

/** Home catalog “Pages” — fixed aspect from lg up; tablet/mobile height follows content. */
export const CATALOG_SEARCH_PAGE_CARD_WIDTH_PX = 280;
export const CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS = "w-full lg:aspect-[26/31]";
export const CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS =
  "relative aspect-[3/2] w-full shrink-0 overflow-hidden rounded-b-xl bg-muted/30 lg:aspect-[4/3]";
export const CATALOG_SEARCH_PAGE_BODY_CLASS =
  "flex shrink-0 flex-col gap-1 px-3 py-2.5 lg:min-h-0 lg:flex-1 xl:gap-1.5 xl:px-4 xl:py-3";
export const CATALOG_SEARCH_PAGE_FOOTER_CLASS =
  "line-clamp-1 text-xs text-muted-foreground lg:mt-auto xl:text-sm";

/** Home catalog Services/Products — content-driven height; image uses 4:3 inset band. */
export const CATALOG_SEARCH_ITEM_CARD_WIDTH_PX = 250;

export const CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS =
  "flex min-h-[420px] w-full flex-col overflow-hidden";
export const CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS =
  "relative aspect-[25/33] w-full shrink-0 overflow-hidden rounded-b-xl bg-muted/30";
export const CATALOG_SEARCH_ITEM_CARD_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-1.5 p-3 xl:gap-2";

/** 1 col ≤420 · 2 cols 421–647 · 3 cols 648–879 · 4 cols 880–1439 · 5 cols ≥1440. */
export const CATALOG_SEARCH_ITEM_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 gap-3 grid-cols-1 catalog-2col:grid-cols-2 catalog-3col:grid-cols-3 catalog-4col:grid-cols-4 catalog-5col:grid-cols-5";

/** Pages — ~280px min track; auto-fill keeps lone cards from stretching full width. */
export const CATALOG_SEARCH_BUSINESS_GRID_CLASS =
  "scroll-mt-20 grid w-full min-w-0 gap-3 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]";

/** Grid cell wrapper — child cards use w-full to fill the track. */
export const CATALOG_SEARCH_GRID_CELL_CLASS = "min-w-0";
