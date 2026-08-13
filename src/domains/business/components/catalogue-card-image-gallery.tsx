"use client";

import {
  useCallback,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CATALOGUE_CARD_GALLERY_MAX_IMAGES } from "@/domains/business/components/business-catalogue-utils";
import { cn } from "@/shared/lib/utils";

const SWIPE_PX = 40;

type CatalogueCardImageGalleryProps = Readonly<{
  images: readonly string[];
  fallback: ReactNode;
  sizes: string;
  hoverScaleClassName?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
}>;

function galleryIndexFromPointer(
  clientX: number,
  width: number,
  count: number,
): number {
  if (width <= 0 || count <= 1) return 0;
  const ratio = Math.min(0.999, Math.max(0, clientX / width));
  return Math.min(count - 1, Math.floor(ratio * count));
}

/** Card photo stack — hover zones (desktop) and swipe (touch), up to 3 photos. */
export function CatalogueCardImageGallery({
  images,
  fallback,
  sizes,
  hoverScaleClassName,
  priority = false,
  fetchPriority,
  loading,
}: CatalogueCardImageGalleryProps) {
  const t = useTranslations("business.catalogue");
  const shown = images
    .map((src) => src.trim())
    .filter(Boolean)
    .slice(0, CATALOGUE_CARD_GALLERY_MAX_IMAGES);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const pointerStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const setGalleryIndex = useCallback((next: number) => {
    if (next === indexRef.current) return;
    indexRef.current = next;
    setIndex(next);
  }, []);

  const activeIndex = shown.length === 0 ? 0 : Math.min(index, shown.length - 1);
  const multi = shown.length > 1;

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!multi || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setGalleryIndex(
      galleryIndexFromPointer(event.clientX - rect.left, rect.width, shown.length),
    );
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!multi || event.pointerType !== "touch") return;
    pointerStartX.current = event.clientX;
    didSwipe.current = false;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!multi || pointerStartX.current == null) return;
    const dx = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) < SWIPE_PX) return;
    didSwipe.current = true;
    const next =
      dx < 0
        ? Math.min(indexRef.current + 1, shown.length - 1)
        : Math.max(indexRef.current - 1, 0);
    setGalleryIndex(next);
  };

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!didSwipe.current) return;
    didSwipe.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  if (shown.length === 0) {
    return fallback;
  }

  return (
    <div
      className="absolute inset-0"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        pointerStartX.current = null;
      }}
      onMouseLeave={() => {
        if (multi) setGalleryIndex(0);
      }}
      onClickCapture={onClickCapture}
    >
      {shown.map((src, imageIndex) => (
        <CatalogImage
          key={src}
          src={src}
          fill
          priority={priority && imageIndex === 0}
          fetchPriority={imageIndex === 0 ? fetchPriority : "low"}
          loading={imageIndex === 0 ? loading : "lazy"}
          sizes={sizes}
          className={cn(
            "transition-opacity duration-200",
            imageIndex === activeIndex ? "opacity-100" : "opacity-0",
            imageIndex === activeIndex && !multi ? hoverScaleClassName : undefined,
          )}
          fallback={imageIndex === activeIndex ? fallback : null}
        />
      ))}
      {multi ? (
        <div
          className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex gap-1"
          aria-hidden
        >
          {shown.map((src, imageIndex) => (
            <span
              key={src}
              className={cn(
                "h-0.5 flex-1 rounded-full shadow-sm",
                imageIndex === activeIndex ? "bg-white" : "bg-white/40",
              )}
            />
          ))}
        </div>
      ) : null}
      {multi ? (
        <span className="sr-only">
          {t("cardPhoto", {
            current: activeIndex + 1,
            total: shown.length,
          })}
        </span>
      ) : null}
    </div>
  );
}
