"use client";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { cn } from "@/shared/lib/utils";

export function BusinessBannerImage({
  src,
  className,
}: Readonly<{
  src: string;
  className?: string;
}>) {
  return (
    <CatalogImage
      src={src}
      alt=""
      fill
      sizes="100vw"
      className={cn("object-cover", className)}
      fallback={<div className="app-soft-gradient h-full w-full" aria-hidden />}
    />
  );
}

function LogoInitialFallback({
  name,
  className,
}: Readonly<{
  name: string;
  className?: string;
}>) {
  const initial = name.trim().charAt(0).toUpperCase();
  if (initial) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-neutral-100 font-bold text-brand-muted",
          className,
        )}
        aria-hidden
      >
        {initial}
      </div>
    );
  }

  return <CatalogMediaPlaceholder variant="business" />;
}

export function BusinessLogoAvatar({
  src,
  name,
  alt,
  className,
  initialClassName,
  fill = true,
  width,
  height,
}: Readonly<{
  src?: string | null;
  name: string;
  alt?: string;
  className?: string;
  initialClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
}>) {
  const trimmed = src?.trim() ?? "";
  const fallback = (
    <LogoInitialFallback name={name} className={initialClassName} />
  );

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
