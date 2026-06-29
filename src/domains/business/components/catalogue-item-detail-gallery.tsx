"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  getCatalogueItemGalleryImages,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_IMG_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_MORE_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_RAIL_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_SINGLE_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_ACTIVE_CLASS,
  BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { cn } from "@/shared/lib/utils";

const DETAIL_THUMBNAIL_MAX = 6;

type CatalogueItemDetailGalleryProps = Readonly<{
  entry: CatalogueItem;
  itemName: string;
  className?: string;
}>;

export function CatalogueItemDetailGallery({
  entry,
  itemName,
  className,
}: CatalogueItemDetailGalleryProps) {
  const t = useTranslations("business");
  const isService = entry.kind === "service";
  const entryKey = `${entry.kind}-${entry.item.id}`;
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setActiveImageIndex(0);
    setFailedImages([]);
  }

  const { item } = entry;
  const allImages = getCatalogueItemGalleryImages(item);
  const thumbSlotCount = Math.min(allImages.length, DETAIL_THUMBNAIL_MAX);
  const thumbnailImages = allImages.slice(0, thumbSlotCount);
  const hiddenImageCount = Math.max(0, allImages.length - DETAIL_THUMBNAIL_MAX);
  const firstHiddenIndex = thumbnailImages.length;
  const activeImage = allImages[activeImageIndex] ?? allImages[0] ?? null;
  const activeImageFailed = activeImage
    ? failedImages.includes(activeImage)
    : false;
  const showImage = Boolean(activeImage) && !activeImageFailed;
  const hasMultipleImages = allImages.length > 1;

  const thumbRail = hasMultipleImages ? (
    <div
      className={BUSINESS_CATALOGUE_DETAIL_GALLERY_RAIL_CLASS}
      aria-label={t("catalogue.detail.galleryLabel")}
    >
      {thumbnailImages.map((imageUrl, index) => {
        const isOverflowSlot =
          hiddenImageCount > 0 && index === thumbnailImages.length - 1;
        const isViewingHiddenImage = activeImageIndex >= firstHiddenIndex;
        const displayImageUrl = isOverflowSlot
          ? isViewingHiddenImage
            ? (allImages[activeImageIndex] ?? imageUrl)
            : (allImages[firstHiddenIndex] ?? imageUrl)
          : imageUrl;
        const isActive = isOverflowSlot
          ? isViewingHiddenImage
          : activeImageIndex === index;

        return (
          <button
            key={`${imageUrl}-${index}`}
            type="button"
            className={cn(
              BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_CLASS,
              isActive && BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_ACTIVE_CLASS,
            )}
            onClick={(event) => {
              event.stopPropagation();
              if (isOverflowSlot && hiddenImageCount > 0) {
                setActiveImageIndex((current) => {
                  if (current < firstHiddenIndex) {
                    return firstHiddenIndex;
                  }
                  return current + 1 < allImages.length
                    ? current + 1
                    : firstHiddenIndex;
                });
                return;
              }
              setActiveImageIndex(index);
            }}
            aria-label={
              isOverflowSlot
                ? t("catalogue.detail.moreImages", { count: hiddenImageCount })
                : t("catalogue.detail.openImage", { index: index + 1 })
            }
          >
            {failedImages.includes(displayImageUrl) ? (
              <CatalogMediaPlaceholder
                variant={isService ? "service" : "product"}
                className="h-full w-full bg-muted"
                iconClassName="size-3 opacity-60"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayImageUrl}
                alt=""
                className="block h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => {
                  setFailedImages((current) =>
                    current.includes(displayImageUrl)
                      ? current
                      : [...current, displayImageUrl],
                  );
                }}
              />
            )}
            {isOverflowSlot && !isViewingHiddenImage ? (
              <span className={BUSINESS_CATALOGUE_DETAIL_GALLERY_MORE_CLASS}>
                +{hiddenImageCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div
      className={cn(
        hasMultipleImages
          ? BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_CLASS
          : BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_SINGLE_CLASS,
        className,
      )}
    >
      {thumbRail}
      <div className={BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_CLASS}>
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeImage!}
            alt={itemName}
            className={BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_IMG_CLASS}
            referrerPolicy="no-referrer"
            onError={() => {
              if (!activeImage) return;
              setFailedImages((current) =>
                current.includes(activeImage) ? current : [...current, activeImage],
              );
            }}
          />
        ) : (
          <CatalogMediaPlaceholder
            variant={isService ? "service" : "product"}
            className="absolute inset-0 h-full w-full"
          />
        )}
      </div>
    </div>
  );
}
