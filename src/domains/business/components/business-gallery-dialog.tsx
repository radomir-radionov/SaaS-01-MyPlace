"use client";

import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { BusinessGalleryImage } from "@/domains/business/components/business-gallery-image";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

export type BusinessGalleryDialogProps = {
  images: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function BusinessGalleryDialog({
  images,
  open,
  onOpenChange,
}: BusinessGalleryDialogProps) {
  const tLoc = useTranslations("business.locationExperience");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "business-card max-h-[90vh] max-w-4xl border-brand-border sm:rounded-2xl",
          popupDialogContentClass,
        )}
      >
        <DialogHeader
          className={cn(popupDialogHeaderClass, "border-b border-brand-border pb-4")}
        >
          <DialogTitleRow>
            <DialogTitle className="business-section-label text-brand-text">
              {tLoc("galleryTitle")}
            </DialogTitle>
          </DialogTitleRow>
        </DialogHeader>
        <div className={cn(popupDialogBodyClass, "max-h-[calc(90vh-5rem)] pb-4")}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="aspect-square overflow-hidden rounded-lg border border-brand-border"
              >
                <BusinessGalleryImage
                  src={url}
                  alt={tLoc("galleryImageAlt", { index: index + 1 })}
                />
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
