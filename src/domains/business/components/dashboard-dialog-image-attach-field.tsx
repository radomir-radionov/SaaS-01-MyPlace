"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  dashboardDialogImageEmptyIconWrapClass,
  dashboardDialogImageHoverOverlayClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import { Label } from "@/shared/components/ui/label";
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
  showLabel?: boolean;
}>;

function previewClassName(variant: DashboardDialogImageFieldVariant, hasImage: boolean) {
  const dashed = !hasImage && "border-dashed";
  switch (variant) {
    case "logo":
      return cn(
        "relative isolate mx-auto flex aspect-square size-20 items-center justify-center overflow-hidden rounded-full border bg-muted",
        dashed,
      );
    case "banner":
      return cn(
        "relative isolate flex aspect-[2.4/1] h-44 w-full items-center justify-center overflow-hidden rounded-md border bg-muted sm:h-52",
        dashed,
      );
    case "item":
      return cn(
        "relative isolate mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center overflow-hidden rounded-lg border bg-muted sm:max-w-[320px]",
        dashed,
      );
  }
}

function previewImageSize(variant: DashboardDialogImageFieldVariant) {
  switch (variant) {
    case "logo":
      return { width: 80, height: 80 };
    case "banner":
      return { width: 640, height: 270 };
    case "item":
      return { width: 400, height: 400 };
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
  showLabel = true,
}: DashboardDialogImageAttachFieldProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const hasImage = imageUrl.trim().length > 0;
  const { width, height } = previewImageSize(variant);
  const isDisabled = disabled || isUploading;

  return (
    <div className="grid min-w-0 gap-2">
      {showLabel ? <Label id={labelId}>{label}</Label> : null}
      <button
        type="button"
        className={cn(
          previewClassName(variant, hasImage),
          "group transition-[opacity,background-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          !isDisabled && "cursor-pointer hover:bg-muted/80",
          isDisabled && "cursor-not-allowed opacity-60",
        )}
        disabled={isDisabled}
        onClick={onAttach}
        aria-labelledby={showLabel ? labelId : undefined}
        aria-label={
          showLabel
            ? undefined
            : hasImage
              ? t("itemImageChange")
              : variant === "logo"
                ? t("portfolioAttachImage")
                : t("imageAttachEmptyHint")
        }
      >
        {hasImage ? (
          <>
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
            {!isUploading && !isDisabled ? (
              <span className={dashboardDialogImageHoverOverlayClass}>
                <span
                  className={cn(
                    dashboardDialogImageEmptyIconWrapClass,
                    variant === "logo" ? "size-10" : "size-12",
                  )}
                >
                  <ImagePlus
                    className={cn(
                      "text-neutral-700",
                      variant === "logo" ? "size-5" : "size-6",
                    )}
                    strokeWidth={2}
                    aria-hidden
                  />
                </span>
              </span>
            ) : null}
          </>
        ) : !isUploading ? (
          <span
            className={cn(
              dashboardDialogImageEmptyIconWrapClass,
              variant === "logo" ? "size-11" : "size-14",
            )}
          >
            <ImagePlus
              className={cn(
                "text-neutral-700",
                variant === "logo" ? "size-5" : "size-7",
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
      </button>
    </div>
  );
}
