"use client";

import { useState, type ImgHTMLAttributes, type ReactNode } from "react";
import Image, { getImageProps } from "next/image";

import {
  BUSINESS_BANNER_IMAGE_QUALITY,
  BUSINESS_BANNER_IMAGE_SIZES,
} from "@/domains/business/lib/business-banner-image";
import {
  CATALOG_BUSINESS_CARD_IMAGE_QUALITY,
  CATALOG_BUSINESS_CARD_IMAGE_SIZES,
} from "@/domains/business/lib/catalog-business-card-image";
import { cn } from "@/shared/lib/utils";

const OPTIMIZED_HOSTS = ["images.unsplash.com"] as const;

function canOptimizeRemoteImage(src: string): boolean {
  try {
    const { hostname } = new URL(src);
    if (OPTIMIZED_HOSTS.includes(hostname as (typeof OPTIMIZED_HOSTS)[number])) {
      return true;
    }
    return hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export type CatalogImageProps = Readonly<{
  src: string;
  alt?: string;
  className?: string;
  /** Fixed aspect container — use `fill` layout. */
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  /** Eager-load above-the-fold LCP candidates (disables lazy loading). */
  priority?: boolean;
  /** Browser fetch hint — use `"high"` only for the single LCP image. */
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  fallback?: ReactNode;
  onError?: () => void;
}>;

/** Optimized catalog/business image with fallback for unknown hosts. */
export function CatalogImage({
  src,
  alt = "",
  className,
  fill = false,
  width,
  height,
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
  fetchPriority,
  loading,
  fallback,
  onError,
}: CatalogImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedFetchPriority =
    fetchPriority ?? (priority ? ("high" as const) : undefined);

  if (failed) {
    return fallback ?? null;
  }

  const handleError = () => {
    setFailed(true);
    onError?.();
  };

  if (canOptimizeRemoteImage(src)) {
    if (priority) {
      const isBanner = sizes === BUSINESS_BANNER_IMAGE_SIZES;
      const { props } = getImageProps({
        src,
        alt,
        ...(fill
          ? {
              fill: true,
              sizes: sizes ?? CATALOG_BUSINESS_CARD_IMAGE_SIZES,
            }
          : {
              width: width ?? 400,
              height: height ?? 300,
              sizes: sizes ?? CATALOG_BUSINESS_CARD_IMAGE_SIZES,
            }),
        quality: isBanner
          ? BUSINESS_BANNER_IMAGE_QUALITY
          : CATALOG_BUSINESS_CARD_IMAGE_QUALITY,
        priority: true,
      });
      const imgProps = { ...props } as ImgHTMLAttributes<HTMLImageElement>;
      delete imgProps.loading;

      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...imgProps}
          alt={alt}
          fetchPriority="high"
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className={cn(
            fill && "absolute inset-0 h-full w-full object-cover",
            className,
          )}
          onError={handleError}
        />
      );
    }

    if (fill) {
      return (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes ?? CATALOG_BUSINESS_CARD_IMAGE_SIZES}
          quality={CATALOG_BUSINESS_CARD_IMAGE_QUALITY}
          priority={false}
          fetchPriority={resolvedFetchPriority}
          loading={loading}
          referrerPolicy="no-referrer"
          className={cn("object-cover", className)}
          onError={handleError}
        />
      );
    }

    return (
      <Image
        src={src}
        alt={alt}
        width={width ?? 400}
        height={height ?? 300}
        sizes={sizes ?? CATALOG_BUSINESS_CARD_IMAGE_SIZES}
        quality={CATALOG_BUSINESS_CARD_IMAGE_QUALITY}
        priority={false}
        fetchPriority={resolvedFetchPriority}
        loading={loading}
        referrerPolicy="no-referrer"
        className={className}
        onError={handleError}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      fetchPriority={resolvedFetchPriority}
      loading={priority ? "eager" : loading}
      className={cn(
        fill && "absolute inset-0 h-full w-full object-cover",
        className,
      )}
      onError={handleError}
    />
  );
}
