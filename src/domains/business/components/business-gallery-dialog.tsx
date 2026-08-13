"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { BusinessGalleryImagePreviewDialog } from "@/domains/business/components/business-gallery-image-preview-dialog";
import { BusinessGalleryImage } from "@/domains/business/components/business-gallery-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { MAX_PORTFOLIO_IMAGES } from "@/domains/business/portfolio-image-constants";
import {
  BUSINESS_PORTFOLIO_GRID_CELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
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
  /** Scroll the grid to this image when the dialog opens. */
  initialIndex?: number;
};

export function BusinessGalleryDialog({
  images,
  open,
  onOpenChange,
  initialIndex = 0,
}: BusinessGalleryDialogProps) {
  const tLoc = useTranslations("business.locationExperience");
  const galleryImages = images.slice(0, MAX_PORTFOLIO_IMAGES);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [lightbox, setLightbox] = useState<{ url: string; alt: string } | null>(
    null,
  );
  const [failedUrls, setFailedUrls] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  useEffect(() => {
    if (open) return;
    queueMicrotask(() => {
      setLightbox(null);
      setFailedUrls(new Set());
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const safeIndex = Math.min(
      Math.max(0, initialIndex),
      Math.max(0, galleryImages.length - 1),
    );
    const target = itemRefs.current[safeIndex];
    if (!target) return;
    requestAnimationFrame(() => {
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }, [open, initialIndex, galleryImages.length]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={cn(
            "business-card flex max-h-[90vh] max-w-4xl flex-col border-brand-border rounded-2xl",
            popupDialogContentClass,
          )}
        >
          <DialogHeader
            className={cn(popupDialogHeaderClass, "border-b border-brand-border pb-3")}
          >
            <DialogTitleRow>
              <DialogTitle className="business-section-label text-brand-text">
                {tLoc("galleryTitle")}
              </DialogTitle>
            </DialogTitleRow>
          </DialogHeader>
          <div
            className={cn(popupDialogBodyClass, "max-h-[calc(90vh-5rem)] pb-4 pt-3")}
          >
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
              {galleryImages.map((url, index) => {
                const alt = tLoc("galleryImageAlt", { index: index + 1 });
                const trimmed = url.trim();
                const isEmpty = !trimmed || failedUrls.has(trimmed);
                const cellClassName = cn(
                  BUSINESS_PORTFOLIO_GRID_CELL_CLASS,
                  "rounded-lg border border-brand-border",
                );

                if (isEmpty) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className={cellClassName}
                      aria-hidden
                    >
                      <CatalogMediaPlaceholder variant="gallery" />
                    </div>
                  );
                }

                return (
                  <button
                    key={`${trimmed}-${index}`}
                    type="button"
                    ref={(node) => {
                      itemRefs.current[index] = node;
                    }}
                    className={cn(
                      cellClassName,
                      "group cursor-pointer transition-shadow hover:ring-2 hover:ring-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                    aria-label={alt}
                    onClick={() => setLightbox({ url: trimmed, alt })}
                  >
                    <BusinessGalleryImage
                      src={trimmed}
                      alt={alt}
                      className="transition-all group-hover:scale-105 group-hover:brightness-110"
                      onError={() => {
                        setFailedUrls((prev) => {
                          const next = new Set(prev);
                          next.add(trimmed);
                          return next;
                        });
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <BusinessGalleryImagePreviewDialog
        imageUrl={lightbox?.url ?? null}
        alt={lightbox?.alt ?? ""}
        open={lightbox !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setLightbox(null);
        }}
        stackAboveDialog
      />
    </>
  );
}
