import { getImageProps } from "next/image";

/** Full-width profile banner (`h-48` / `sm:h-64`). */
export const BUSINESS_BANNER_IMAGE_SIZES = "100vw";

export const BUSINESS_BANNER_IMAGE_QUALITY = 72;

type BusinessBannerImageOptions = Readonly<{
  src: string;
  alt?: string;
  priority?: boolean;
}>;

/** Shared Next/Image props for business profile banners (preload + render). */
export function getBusinessBannerImageProps({
  src,
  alt = "",
  priority = true,
}: BusinessBannerImageOptions) {
  return getImageProps({
    src,
    alt,
    fill: true,
    sizes: BUSINESS_BANNER_IMAGE_SIZES,
    quality: BUSINESS_BANNER_IMAGE_QUALITY,
    priority,
  });
}
