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
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_CLASS =
  "relative h-[234px] w-[208px] min-h-[234px] min-w-[208px] shrink-0 overflow-hidden rounded-xl border border-brand-border bg-muted";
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

/** Detail gallery row — thumb rail + hero, never wraps horizontally. */
export const BUSINESS_CATALOGUE_DETAIL_GALLERY_CLASS =
  "mx-auto max-w-full overflow-x-clip";

/** Full-page item detail — same width as catalogue detail dialog. */
export const BUSINESS_CATALOGUE_PAGE_DETAIL_CARD_CLASS =
  "business-card w-[min(470px,calc(100vw-1rem))] min-w-0 max-w-[min(470px,calc(100vw-1rem))] overflow-hidden rounded-2xl border-brand-border sm:w-[min(470px,calc(100vw-1.5rem))] sm:max-w-[min(470px,calc(100vw-1.5rem))]";

/** Centers the item detail card on the page (matches dialog placement). */
export const BUSINESS_CATALOGUE_PAGE_DETAIL_CENTER_CLASS =
  "flex w-full items-center justify-center py-6 sm:py-8";

/** Fills the viewport below the fixed header (4rem) — detail card section only. */
export const BUSINESS_CATALOGUE_PAGE_DETAIL_VIEWPORT_CLASS =
  "min-h-[calc(100dvh-4rem)]";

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
