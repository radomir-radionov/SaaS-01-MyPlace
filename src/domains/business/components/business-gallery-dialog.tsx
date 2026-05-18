"use client";

import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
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
          "business-card max-h-[90vh] max-w-4xl gap-0 overflow-hidden border-brand-border p-0 sm:rounded-2xl",
        )}
      >
        <DialogHeader className="border-b border-brand-border px-6 py-4 text-left">
          <DialogTitle className="business-section-label text-brand-text">
            {tLoc("galleryTitle")}
          </DialogTitle>
        </DialogHeader>
        <div className="max-h-[calc(90vh-5rem)] overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="aspect-square overflow-hidden rounded-lg border border-brand-border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={tLoc("galleryImageAlt", { index: index + 1 })}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
