import { getImageProps } from "next/image";

import { CATALOG_SEARCH_PAGE_CARD_WIDTH_PX } from "@/domains/business/components/business-catalogue-grid";

/** Matches catalog-page grid breakpoints (1→5 columns). Caps at card width. */
export const CATALOG_BUSINESS_CARD_IMAGE_SIZES = `(max-width: 420px) 100vw, (max-width: 648px) 50vw, (max-width: 880px) 33vw, (max-width: 1439px) 25vw, ${CATALOG_SEARCH_PAGE_CARD_WIDTH_PX}px`;

/** Slightly lower quality — cards are small; saves ~70–80 KiB on LCP banners. */
export const CATALOG_BUSINESS_CARD_IMAGE_QUALITY = 68;

type CatalogBusinessCardImageOptions = Readonly<{
  src: string;
  alt?: string;
  priority?: boolean;
}>;

/** Shared Next/Image props for catalog business card heroes (preload + render). */
export function getCatalogBusinessCardImageProps({
  src,
  alt = "",
  priority = false,
}: CatalogBusinessCardImageOptions) {
  return getImageProps({
    src,
    alt,
    fill: true,
    sizes: CATALOG_BUSINESS_CARD_IMAGE_SIZES,
    quality: CATALOG_BUSINESS_CARD_IMAGE_QUALITY,
    priority,
  });
}
