"use client";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { cn } from "@/shared/lib/utils";

const GALLERY_THUMB_SIZES = "(max-width: 1219px) 33vw, 20vw";

type BusinessGalleryImageProps = Readonly<{
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  onError?: () => void;
}>;

export function BusinessGalleryImage({
  src,
  alt,
  className,
  sizes = GALLERY_THUMB_SIZES,
  onError,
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
      fill
      sizes={sizes}
      className={cn("object-cover", className)}
      onError={onError}
      fallback={
        <CatalogMediaPlaceholder
          variant="gallery"
          className={cn("absolute inset-0 h-full w-full", className)}
          iconClassName="size-8 opacity-50 sm:size-9"
        />
      }
    />
  );
}
