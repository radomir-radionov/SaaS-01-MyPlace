"use client";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { cn } from "@/shared/lib/utils";

export function ReviewAttachmentImage({
  src,
  alt,
  className,
  fill = false,
}: Readonly<{
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
}>) {
  return (
    <CatalogImage
      src={src}
      alt={alt}
      fill={fill}
      className={className}
      fallback={
        <CatalogMediaPlaceholder
          variant="gallery"
          iconClassName="size-6 opacity-50"
        />
      }
    />
  );
}

export function ReviewAttachmentThumbnail({
  src,
  alt,
  className,
}: Readonly<{
  src: string;
  alt: string;
  className?: string;
}>) {
  return (
    <div
      className={cn(
        "relative aspect-square overflow-hidden rounded-md border border-brand-border bg-muted",
        className,
      )}
    >
      <ReviewAttachmentImage src={src} alt={alt} fill className="object-cover" />
    </div>
  );
}
