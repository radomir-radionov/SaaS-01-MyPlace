"use client";

import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogTitle } from "@/shared/components/ui/dialog";
import { DialogImageCloseFrame } from "@/shared/components/ui/dialog-image-close-frame";
import { BusinessGalleryImage } from "@/domains/business/components/business-gallery-image";
import {
  BUSINESS_PORTFOLIO_LIGHTBOX_DIALOG_CLASS,
  BUSINESS_PORTFOLIO_LIGHTBOX_IMAGE_SHELL_CLASS,
  BUSINESS_PORTFOLIO_LIGHTBOX_MAX_WIDTH_SM_PX,
} from "@/domains/business/components/business-catalogue-grid";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const PREVIEW_IMAGE_SIZES = `(max-width: 640px) 92vw, ${BUSINESS_PORTFOLIO_LIGHTBOX_MAX_WIDTH_SM_PX}px`;

export type BusinessGalleryImagePreviewDialogProps = {
  imageUrl: string | null;
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Render above an already-open dialog (portfolio grid). */
  stackAboveDialog?: boolean;
};

export function BusinessGalleryImagePreviewDialog({
  imageUrl,
  alt,
  open,
  onOpenChange,
  stackAboveDialog = false,
}: BusinessGalleryImagePreviewDialogProps) {
  const t = useTranslations("business");
  const url = imageUrl?.trim() ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          BUSINESS_PORTFOLIO_LIGHTBOX_DIALOG_CLASS,
          "overflow-hidden rounded-2xl border-0 bg-transparent shadow-none",
          popupDialogContentClass,
          stackAboveDialog && "z-[60]",
        )}
        overlayClassName={
          stackAboveDialog ? "z-[60] bg-black/85" : undefined
        }
      >
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <DialogImageCloseFrame
          closeLabel={t("catalogue.detail.close")}
          className={cn(
            BUSINESS_PORTFOLIO_LIGHTBOX_IMAGE_SHELL_CLASS,
            "rounded-2xl bg-black",
          )}
        >
          {url ? (
            <BusinessGalleryImage
              src={url}
              alt={alt}
              sizes={PREVIEW_IMAGE_SIZES}
              className="object-cover object-center"
              onError={() => onOpenChange(false)}
            />
          ) : null}
        </DialogImageCloseFrame>
      </DialogContent>
    </Dialog>
  );
}
