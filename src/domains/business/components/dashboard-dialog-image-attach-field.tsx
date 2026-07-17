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

export type DashboardDialogImageFieldVariant = "logo" | "banner" | "item";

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
}>;

function previewClassName(variant: DashboardDialogImageFieldVariant, hasImage: boolean) {
  const dashed = !hasImage && "border-dashed";
  switch (variant) {
    case "logo":
      return cn(
        "relative isolate flex aspect-square size-[300px] min-h-[300px] min-w-[300px] items-center justify-center overflow-hidden rounded-full border bg-muted",
        dashed,
      );
    case "banner":
      return cn(
        "relative isolate flex aspect-[2.4/1] w-full min-w-0 max-w-full items-center justify-center overflow-hidden rounded-md border bg-muted",
        dashed,
      );
    case "item":
      return cn(
        "relative isolate flex aspect-square size-[300px] min-h-[300px] min-w-[300px] w-full items-center justify-center overflow-hidden rounded-lg border bg-muted",
        dashed,
      );
  }
}

function previewImageSize(variant: DashboardDialogImageFieldVariant) {
  switch (variant) {
    case "logo":
      return { width: 300, height: 300 };
    case "banner":
      return { width: 640, height: 270 };
    case "item":
      return { width: 300, height: 300 };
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
}: DashboardDialogImageAttachFieldProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const hasImage = imageUrl.trim().length > 0;
  const { width, height } = previewImageSize(variant);
  const isDisabled = disabled || isUploading;
  const resolvedChangeLabel = changeLabel ?? t("itemImageChange");
  const resolvedRemoveLabel = removeLabel ?? t("itemImageRemove");

  const previewShellClass = cn(
    previewClassName(variant, hasImage),
    "w-full",
    isDisabled && "opacity-60",
  );

  const previewContent = (
    <>
      {hasImage ? (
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
      ) : !isUploading ? (
        <span
          className={cn(
            dashboardDialogImageEmptyIconWrapClass,
            variant === "logo" ? "size-16" : "size-14",
          )}
        >
          <ImagePlus
            className={cn(
              "text-neutral-700",
              variant === "logo" ? "size-8" : "size-7",
            )}
            strokeWidth={2}
            aria-hidden
          />
        </span>
      ) : null}
      {isUploading ? (
        <span className="absolute inset-0 z-20 flex items-center justify-center bg-neutral-900/70">
          <Loader2 className="size-6 animate-spin text-foreground" aria-hidden />
        </span>
      ) : null}
    </>
  );

  const emptyPreview = (
    <button
      type="button"
      className={cn(
        previewShellClass,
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
          "transition-[opacity,background-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          !isDisabled && "cursor-pointer",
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
                ? "mx-auto w-[300px] min-w-[300px]"
                : "mx-auto w-full min-w-[300px] max-w-[300px]",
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
                ? "mx-auto w-[300px] min-w-[300px]"
                : "mx-auto w-full min-w-[300px] max-w-[300px]",
          )}
        >
          {imagePreview}
        </div>
      )}
    </div>
  );
}
