"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  dashboardDialogCatalogImageRemoveButtonClass,
  dashboardDialogImageEmptyIconWrapClass,
  dashboardDialogImageHoverOverlayClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import { Label } from "@/shared/components/ui/label";
import { DialogImageCloseFrame } from "@/shared/components/ui/dialog-image-close-frame";
import { cn } from "@/shared/lib/utils";
import {
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  businessCatalogueCardImageHeightPx,
  CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX,
} from "@/domains/business/components/business-catalogue-grid";

const CATALOG_ITEM_DIALOG_MAIN_PREVIEW_WIDTH_PX =
  CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX;
const catalogItemDialogMainPreviewHeightPx = businessCatalogueCardImageHeightPx(
  CATALOG_ITEM_DIALOG_MAIN_PREVIEW_WIDTH_PX,
);
const CATALOG_ITEM_DIALOG_COMPACT_PREVIEW_WIDTH_PX = 144;

export type DashboardDialogImageFieldVariant = "logo" | "banner" | "item";

export type DashboardDialogLogoDensity = "default" | "compact";
export type DashboardDialogItemDensity = "default" | "compact";

type DashboardDialogImageAttachFieldProps = Readonly<{
  variant: DashboardDialogImageFieldVariant;
  label: string;
  labelId: string;
  imageUrl: string;
  disabled: boolean;
  isUploading: boolean;
  onAttach: () => void;
  /** When set, shows a remove control on filled images. */
  onRemove?: () => void;
  showLabel?: boolean;
  closeLabel?: string;
  changeLabel?: string;
  removeLabel?: string;
  /** Logo preview size — `compact` for inline rows in basics editor. */
  logoDensity?: DashboardDialogLogoDensity;
  /** Catalog item hero — `compact` for side-by-side seller forms. */
  itemDensity?: DashboardDialogItemDensity;
}>;

function logoPreviewSizeClass(density: DashboardDialogLogoDensity) {
  return density === "compact"
    ? "size-20 min-h-20 min-w-20"
    : "size-[300px] min-h-[300px] min-w-[300px]";
}

function previewClassName(
  variant: DashboardDialogImageFieldVariant,
  hasImage: boolean,
  logoDensity: DashboardDialogLogoDensity,
  itemDensity: DashboardDialogItemDensity,
) {
  const dashed = !hasImage && "border-dashed";
  switch (variant) {
    case "logo":
      return cn(
        "relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-full border bg-muted",
        logoPreviewSizeClass(logoDensity),
        dashed,
      );
    case "banner":
      return cn(
        "relative isolate flex aspect-[2.4/1] w-full min-w-0 max-w-full items-center justify-center overflow-hidden rounded-md border bg-muted",
        dashed,
      );
    case "item":
      return cn(
        BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
        "rounded-lg border bg-muted",
        itemDensity === "compact"
          ? "w-36 min-w-36 max-w-36 shrink-0"
          : "w-full min-w-0 max-w-full",
        dashed,
      );
  }
}

function previewImageSize(
  variant: DashboardDialogImageFieldVariant,
  logoDensity: DashboardDialogLogoDensity,
  itemDensity: DashboardDialogItemDensity,
) {
  switch (variant) {
    case "logo":
      return logoDensity === "compact"
        ? { width: 80, height: 80 }
        : { width: 300, height: 300 };
    case "banner":
      return { width: 640, height: 270 };
    case "item":
      return itemDensity === "compact"
        ? {
            width: CATALOG_ITEM_DIALOG_COMPACT_PREVIEW_WIDTH_PX,
            height: businessCatalogueCardImageHeightPx(
              CATALOG_ITEM_DIALOG_COMPACT_PREVIEW_WIDTH_PX,
            ),
          }
        : {
            width: CATALOG_ITEM_DIALOG_MAIN_PREVIEW_WIDTH_PX,
            height: catalogItemDialogMainPreviewHeightPx,
          };
  }
}

export function DashboardDialogImageAttachField({
  variant,
  label,
  labelId,
  imageUrl,
  disabled,
  isUploading,
  onAttach,
  onRemove,
  showLabel = true,
  closeLabel,
  changeLabel,
  removeLabel,
  logoDensity = "default",
  itemDensity = "default",
}: DashboardDialogImageAttachFieldProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const hasImage = imageUrl.trim().length > 0;
  const { width, height } = previewImageSize(variant, logoDensity, itemDensity);
  const isDisabled = disabled || isUploading;
  const resolvedChangeLabel = changeLabel ?? t("itemImageChange");
  const resolvedRemoveLabel = removeLabel ?? t("itemImageRemove");

  const isCompactItem = variant === "item" && itemDensity === "compact";
  const isCatalogItem = variant === "item";
  const previewShellClass = cn(
    previewClassName(variant, hasImage, logoDensity, itemDensity),
    variant === "logo" && logoDensity === "compact"
      ? "shrink-0"
      : isCompactItem
        ? "shrink-0"
        : "w-full",
    isDisabled && "opacity-60",
  );

  const emptyIconSizeClass =
    variant === "logo"
      ? logoDensity === "compact"
        ? "size-10"
        : "size-16"
      : isCompactItem
        ? "size-10"
        : "size-14";
  const emptyIconGlyphClass =
    variant === "logo"
      ? logoDensity === "compact"
        ? "size-5"
        : "size-8"
      : isCompactItem
        ? "size-5"
        : "size-7";

  const previewContent = (
    <div
      className={cn(
        isCatalogItem && "pointer-events-none size-full",
        isCatalogItem && !hasImage && "relative min-h-full",
      )}
    >
      {hasImage ? (
        isCatalogItem ? (
          <CatalogImage
            src={imageUrl}
            alt=""
            fill
            sizes={`${width}px`}
            className="z-0 object-cover"
            fallback={
              <CatalogMediaPlaceholder
                variant="gallery"
                className="absolute inset-0 h-full w-full"
                iconClassName="size-6"
              />
            }
          />
        ) : (
          <CatalogImage
            src={imageUrl}
            alt=""
            width={width}
            height={height}
            className="relative z-0 size-full object-cover"
            fallback={
              <CatalogMediaPlaceholder
                variant={variant === "logo" ? "business" : "gallery"}
                iconClassName={variant === "logo" ? "size-5" : "size-6"}
              />
            }
          />
        )
      ) : !isUploading ? (
        isCatalogItem ? (
          <span className="absolute inset-0 flex items-center justify-center">
            <span
              className={cn(
                dashboardDialogImageEmptyIconWrapClass,
                emptyIconSizeClass,
              )}
            >
              <ImagePlus
                className={cn("text-neutral-700", emptyIconGlyphClass)}
                strokeWidth={2}
                aria-hidden
              />
            </span>
          </span>
        ) : (
          <span
            className={cn(
              dashboardDialogImageEmptyIconWrapClass,
              emptyIconSizeClass,
            )}
          >
            <ImagePlus
              className={cn("text-neutral-700", emptyIconGlyphClass)}
              strokeWidth={2}
              aria-hidden
            />
          </span>
        )
      ) : null}
      {isUploading ? (
        <span className="absolute inset-0 z-20 flex items-center justify-center bg-neutral-900/70">
          <Loader2 className="size-6 animate-spin text-foreground" aria-hidden />
        </span>
      ) : null}
    </div>
  );

  const emptyPreview = (
    <button
      type="button"
      className={cn(
        previewShellClass,
        isCatalogItem && "block w-full p-0",
        "group transition-[opacity,background-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        !isDisabled && "cursor-pointer hover:bg-muted/80",
        isDisabled && "cursor-not-allowed",
      )}
      disabled={isDisabled}
      onClick={onAttach}
      aria-labelledby={showLabel ? labelId : undefined}
      aria-label={
        showLabel
          ? undefined
          : variant === "logo"
            ? t("portfolioAttachImage")
            : t("imageAttachEmptyHint")
      }
    >
      {previewContent}
    </button>
  );

  const filledPreview = (
    <div className="group relative">
      <button
        type="button"
        className={cn(
          previewShellClass,
          isCatalogItem && "block w-full p-0",
          "transition-[opacity,background-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          !isDisabled && "cursor-pointer hover:bg-muted/80",
          isDisabled && "cursor-not-allowed",
        )}
        disabled={isDisabled}
        onClick={onAttach}
        aria-label={resolvedChangeLabel}
      >
        {previewContent}
        {!isUploading ? (
          <span className={dashboardDialogImageHoverOverlayClass}>
            <span className={cn(dashboardDialogImageEmptyIconWrapClass, "size-12")}>
              <ImagePlus
                className="size-6 text-neutral-700"
                strokeWidth={2}
                aria-hidden
              />
            </span>
          </span>
        ) : null}
      </button>
      {onRemove && !isUploading ? (
        <button
          type="button"
          className={dashboardDialogCatalogImageRemoveButtonClass}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          disabled={isDisabled}
          aria-label={resolvedRemoveLabel}
        >
          <Trash2 className="size-3.5 text-destructive" aria-hidden />
        </button>
      ) : null}
    </div>
  );

  const imagePreview = hasImage ? filledPreview : emptyPreview;

  const logoWrapClass =
    logoDensity === "compact"
      ? "shrink-0"
      : "mx-auto w-[300px] min-w-[300px]";
  const itemWrapClass = isCompactItem ? "shrink-0" : "w-full min-w-0";

  return (
    <div className="grid min-w-0 gap-2">
      {showLabel ? <Label id={labelId}>{label}</Label> : null}
      {closeLabel ? (
        <DialogImageCloseFrame
          closeLabel={closeLabel}
          className={cn(
            variant === "banner"
              ? "w-full min-w-0"
              : variant === "logo"
                ? logoWrapClass
                : itemWrapClass,
          )}
        >
          {imagePreview}
        </DialogImageCloseFrame>
      ) : (
        <div
          className={cn(
            variant === "banner"
              ? "w-full min-w-0"
              : variant === "logo"
                ? logoWrapClass
                : itemWrapClass,
          )}
        >
          {imagePreview}
        </div>
      )}
    </div>
  );
}
