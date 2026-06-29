"use client";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { cn } from "@/shared/lib/utils";

const GALLERY_THUMB_WIDTH = 240;
const GALLERY_THUMB_HEIGHT = 180;
const GALLERY_THUMB_SIZES = "(max-width: 1219px) 33vw, 20vw";

type BusinessGalleryImageProps = Readonly<{
  src: string;
  alt: string;
  className?: string;
}>;

export function BusinessGalleryImage({
  src,
  alt,
  className,
}: BusinessGalleryImageProps) {
  const trimmed = src.trim();
  if (!trimmed) {
    return (
      <CatalogMediaPlaceholder
        variant="gallery"
        className={className}
        iconClassName="size-8 opacity-50 sm:size-9"
      />
    );
  }

  return (
    <CatalogImage
      src={trimmed}
      alt={alt}
      width={GALLERY_THUMB_WIDTH}
      height={GALLERY_THUMB_HEIGHT}
      sizes={GALLERY_THUMB_SIZES}
      className={cn("h-full w-full object-cover", className)}
      fallback={
        <CatalogMediaPlaceholder
          variant="gallery"
          className={className}
          iconClassName="size-8 opacity-50 sm:size-9"
        />
      }
    />
  );
}
