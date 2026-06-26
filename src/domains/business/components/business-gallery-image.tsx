"use client";

import { useState } from "react";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { cn } from "@/shared/lib/utils";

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
  const [failed, setFailed] = useState(() => src.trim().length === 0);

  if (failed) {
    return (
      <CatalogMediaPlaceholder
        variant="gallery"
        className={className}
        iconClassName="size-8 opacity-50 sm:size-9"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
