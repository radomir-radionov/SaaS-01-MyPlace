"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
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
  BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_MORE_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_ROOT_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_HERO_IMG_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_ACTIVE_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_RAIL_CLASS,
  businessCatalogueItemPageHeroClass,
  BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_SHELL_CLASS,
  BUSINESS_CATALOGUE_QUICK_VIEW_GALLERY_ROOT_CLASS,
  BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_ACTIVE_CLASS,
  BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_CLASS,
  BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_RAIL_CLASS,
  BUSINESS_CATALOGUE_QUICK_VIEW_THUMB_RAIL_CLASS,
  businessCatalogueQuickViewHeroClass,
  businessCatalogueQuickViewHeroImgClass,
  businessCatalogueQuickViewProductHeroClass,
  businessCatalogueQuickViewProductHeroImgClass,
} from "@/domains/business/components/business-catalogue-grid";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const DETAIL_THUMBNAIL_MAX = 6;

export type CatalogueItemGalleryPresentation =
  | "compact"
  | "page"
  | "quickView"
  | "quickViewProduct";

type GalleryState = Readonly<{
  entry: CatalogueItem;
  itemName: string;
  isService: boolean;
  allImages: string[];
  thumbnailImages: string[];
  hiddenImageCount: number;
  firstHiddenIndex: number;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  failedImages: string[];
  markImageFailed: (url: string) => void;
  activeImage: string | null;
  showImage: boolean;
  hasMultipleImages: boolean;
}>;

const GalleryStateContext = createContext<GalleryState | null>(null);

function useGalleryState(): GalleryState {
  const ctx = useContext(GalleryStateContext);
  if (!ctx) {
    throw new Error(
      "CatalogueItemDetailGallery parts must be used within CatalogueItemDetailGalleryScope",
    );
  }
  return ctx;
}

function useCatalogueItemDetailGalleryState(
  entry: CatalogueItem,
  itemName: string,
): GalleryState {
  const entryKey = `${entry.kind}-${entry.item.id}`;
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setActiveImageIndex(0);
    setFailedImages([]);
  }

  const isService = entry.kind === "service";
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

  const markImageFailed = (url: string) => {
    setFailedImages((current) =>
      current.includes(url) ? current : [...current, url],
    );
  };

  return {
    entry,
    itemName,
    isService,
    allImages,
    thumbnailImages,
    hiddenImageCount,
    firstHiddenIndex,
    activeImageIndex,
    setActiveImageIndex,
    failedImages,
    markImageFailed,
    activeImage,
    showImage,
    hasMultipleImages,
  };
}

export function CatalogueItemDetailGalleryScope({
  entry,
  itemName,
  children,
}: Readonly<{
  entry: CatalogueItem;
  itemName: string;
  children: ReactNode;
}>) {
  const state = useCatalogueItemDetailGalleryState(entry, itemName);
  return (
    <GalleryStateContext.Provider value={state}>
      {children}
    </GalleryStateContext.Provider>
  );
}

function CatalogueItemDetailGalleryThumbs({
  presentation,
  className,
}: Readonly<{
  presentation: CatalogueItemGalleryPresentation;
  className?: string;
}>) {
  const t = useTranslations("business");
  const {
    entry,
    isService,
    allImages,
    thumbnailImages,
    hiddenImageCount,
    firstHiddenIndex,
    activeImageIndex,
    setActiveImageIndex,
    failedImages,
    markImageFailed,
    hasMultipleImages,
  } = useGalleryState();

  if (!hasMultipleImages) return null;

  const isPage = presentation === "page";
  const isProductPanel = presentation === "quickViewProduct";
  const isQuickView = presentation === "quickView" || isProductPanel;

  const railClass = isPage
    ? BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_RAIL_CLASS
    : isProductPanel
      ? BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_RAIL_CLASS
      : isQuickView
        ? BUSINESS_CATALOGUE_QUICK_VIEW_THUMB_RAIL_CLASS
        : BUSINESS_CATALOGUE_DETAIL_GALLERY_RAIL_CLASS;

  const thumbClass = isPage
    ? BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_CLASS
    : isProductPanel
      ? BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_CLASS
      : BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_CLASS;

  return (
    <div
      className={cn(railClass, className)}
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
              thumbClass,
              isActive &&
                (isPage
                  ? BUSINESS_CATALOGUE_ITEM_PAGE_THUMB_ACTIVE_CLASS
                  : isProductPanel
                    ? BUSINESS_CATALOGUE_QUICK_VIEW_PRODUCT_THUMB_ACTIVE_CLASS
                    : BUSINESS_CATALOGUE_DETAIL_GALLERY_THUMB_ACTIVE_CLASS),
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
                  markImageFailed(displayImageUrl);
                }}
              />
            )}
            {isOverflowSlot && !isViewingHiddenImage ? (
              <span
                className={
                  isPage
                    ? BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_MORE_CLASS
                    : BUSINESS_CATALOGUE_DETAIL_GALLERY_MORE_CLASS
                }
              >
                +{hiddenImageCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function CatalogueItemDetailGalleryHero({
  presentation,
  className,
}: Readonly<{
  presentation: CatalogueItemGalleryPresentation;
  className?: string;
}>) {
  const {
    entry,
    itemName,
    isService,
    activeImage,
    showImage,
    markImageFailed,
  } = useGalleryState();

  const isPage = presentation === "page";
  const isQuickView = presentation === "quickView";
  const isProductPanel = presentation === "quickViewProduct";
  const catalogKind = isService ? "service" : "product";

  const heroClass = isPage
    ? businessCatalogueItemPageHeroClass()
    : isProductPanel
      ? businessCatalogueQuickViewProductHeroClass()
      : isQuickView
        ? businessCatalogueQuickViewHeroClass(catalogKind)
        : BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_CLASS;

  const imgClass = isPage
    ? BUSINESS_CATALOGUE_ITEM_PAGE_HERO_IMG_CLASS
    : isProductPanel
      ? businessCatalogueQuickViewProductHeroImgClass()
      : isQuickView
        ? businessCatalogueQuickViewHeroImgClass(catalogKind)
        : BUSINESS_CATALOGUE_DETAIL_GALLERY_HERO_IMG_CLASS;

  return (
    <div className={cn(heroClass, className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={activeImage!}
          alt={itemName}
          className={imgClass}
          referrerPolicy="no-referrer"
          onError={() => {
            if (activeImage) markImageFailed(activeImage);
          }}
        />
      ) : (
        <CatalogMediaPlaceholder
          variant={isService ? "service" : "product"}
          className={
            isProductPanel ? "absolute inset-0 size-full" : "absolute inset-0 h-full w-full"
          }
        />
      )}
    </div>
  );
}

type CatalogueItemDetailGalleryProps = Readonly<{
  entry: CatalogueItem;
  itemName: string;
  className?: string;
  presentation?: CatalogueItemGalleryPresentation;
}>;

export function CatalogueItemDetailGallery({
  entry,
  itemName,
  className,
  presentation = "compact",
}: CatalogueItemDetailGalleryProps) {
  const isQuickView =
    presentation === "quickView" || presentation === "quickViewProduct";

  return (
    <CatalogueItemDetailGalleryScope entry={entry} itemName={itemName}>
      <CatalogueItemDetailGalleryInner
        presentation={presentation}
        className={className}
        isQuickView={isQuickView}
      />
    </CatalogueItemDetailGalleryScope>
  );
}

/** Hero + thumbs split for Wildberries-style product quick view (use inside Scope). */
export function CatalogueItemDetailGalleryProductQuickViewParts({
  className,
  detailPageHref,
  onDetailPageClick,
}: Readonly<{
  className?: string;
  heroClassName?: string;
  thumbsClassName?: string;
  detailPageHref?: string;
  onDetailPageClick?: () => void;
}>) {
  const { itemName } = useGalleryState();
  const hero = (
    <CatalogueItemDetailGalleryHero presentation="quickViewProduct" />
  );

  return (
    <div
      data-product-dialog-image
      className={cn(
        BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_SHELL_CLASS,
        className,
      )}
    >
      {detailPageHref ? (
        <Link
          href={detailPageHref}
          onClick={onDetailPageClick}
          className="absolute inset-0 block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={itemName}
        >
          {hero}
        </Link>
      ) : (
        hero
      )}
      <CatalogueItemDetailGalleryThumbs presentation="quickViewProduct" />
    </div>
  );
}

export function CatalogueItemDetailGalleryProductThumbs({
  className,
}: Readonly<{ className?: string }>) {
  return (
    <CatalogueItemDetailGalleryThumbs
      presentation="quickViewProduct"
      className={className}
    />
  );
}

function CatalogueItemDetailGalleryInner({
  presentation,
  className,
  isQuickView,
}: Readonly<{
  presentation: CatalogueItemGalleryPresentation;
  className?: string;
  isQuickView: boolean;
}>) {
  const { entry, hasMultipleImages, isService } = useGalleryState();
  const catalogKind = isService ? "service" : "product";

  if (presentation === "quickViewProduct") {
    return (
      <CatalogueItemDetailGalleryProductQuickViewParts className={className} />
    );
  }

  if (presentation === "page") {
    return (
      <div className={cn(BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_ROOT_CLASS, className)}>
        <CatalogueItemDetailGalleryHero presentation="page" />
        {hasMultipleImages ? (
          <CatalogueItemDetailGalleryThumbs presentation="page" />
        ) : null}
      </div>
    );
  }

  if (isQuickView) {
    return (
      <div
        className={cn(
          BUSINESS_CATALOGUE_QUICK_VIEW_GALLERY_ROOT_CLASS,
          catalogKind === "product" && "sm:max-w-[min(100%,420px)]",
          className,
        )}
      >
        <CatalogueItemDetailGalleryHero presentation={presentation} />
        <CatalogueItemDetailGalleryThumbs presentation={presentation} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        hasMultipleImages
          ? BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_CLASS
          : BUSINESS_CATALOGUE_DETAIL_GALLERY_ROOT_SINGLE_CLASS,
        className,
      )}
    >
      {hasMultipleImages ? (
        <CatalogueItemDetailGalleryThumbs presentation="compact" />
      ) : null}
      <CatalogueItemDetailGalleryHero presentation="compact" />
    </div>
  );
}
