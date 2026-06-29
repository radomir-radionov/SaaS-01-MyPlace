import { getImageProps } from "next/image";

/** Request / message list row thumbnail (`w-20` = 80px). */
export const REQUEST_ROW_THUMBNAIL_SIZE_PX = 80;

export const REQUEST_ROW_THUMBNAIL_SIZES = "80px";

export const REQUEST_ROW_THUMBNAIL_QUALITY = 70;

type RequestRowThumbnailImageOptions = Readonly<{
  src: string;
  alt?: string;
  priority?: boolean;
}>;

/** Shared Next/Image props for request-row thumbnails (preload + render). */
export function getRequestRowThumbnailImageProps({
  src,
  alt = "",
  priority = false,
}: RequestRowThumbnailImageOptions) {
  return getImageProps({
    src,
    alt,
    width: REQUEST_ROW_THUMBNAIL_SIZE_PX,
    height: REQUEST_ROW_THUMBNAIL_SIZE_PX,
    sizes: REQUEST_ROW_THUMBNAIL_SIZES,
    quality: REQUEST_ROW_THUMBNAIL_QUALITY,
    priority,
  });
}
