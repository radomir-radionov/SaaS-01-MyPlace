"use client";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { BUSINESS_BANNER_IMAGE_SIZES } from "@/domains/business/lib/business-banner-image";
import { cn } from "@/shared/lib/utils";

export function BusinessBannerImage({
  src,
  className,
  priority = true,
}: Readonly<{
  src: string;
  className?: string;
  priority?: boolean;
}>) {
  return (
    <CatalogImage
      src={src}
      alt=""
      fill
      sizes={BUSINESS_BANNER_IMAGE_SIZES}
      priority={priority}
      className={cn("object-cover", className)}
      fallback={<div className="app-soft-gradient h-full w-full" aria-hidden />}
    />
  );
}

export function BusinessLogoAvatar({
  src,
  name,
  alt,
  className,
  fill = true,
  width,
  height,
}: Readonly<{
  src?: string | null;
  name: string;
  alt?: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
}>) {
  const trimmed = src?.trim() ?? "";
  const fallback = <CatalogMediaPlaceholder variant="business" />;

  if (!trimmed) {
    return fallback;
  }

  return (
    <CatalogImage
      src={trimmed}
      alt={alt ?? name}
      fill={fill}
      width={width}
      height={height}
      className={className}
      fallback={fallback}
    />
  );
}
