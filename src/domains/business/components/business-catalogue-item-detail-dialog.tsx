"use client";

import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogueItemDetailView } from "@/domains/business/components/business-catalogue-item-detail-view";
import { BUSINESS_CATALOGUE_ITEM_DIALOG_WIDTH_CLASS, BUSINESS_CATALOGUE_PRODUCT_DIALOG_HEIGHT_CLASS, BUSINESS_CATALOGUE_PRODUCT_DIALOG_SHELL_RADIUS_CLASS } from "@/domains/business/components/business-catalogue-grid";
import type { BusinessPublic } from "@/domains/business/schemas";
import { Dialog, DialogContent, DialogTitle } from "@/shared/components/ui/dialog";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

export type BusinessCatalogueItemDetailDialogProps = {
  businessId: number;
  slug: string;
  /** When set (e.g. home catalog search), links to `/business/[slug]`. */
  businessName?: string;
  business?: BusinessPublic | null;
  entry: CatalogueItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formatCategory: (category: string) => string;
};

export function BusinessCatalogueItemDetailDialog({
  businessId,
  slug,
  businessName,
  business,
  entry,
  open,
  onOpenChange,
  formatCategory,
}: BusinessCatalogueItemDetailDialogProps) {
  void businessId;
  if (!entry) return null;

  return (
    <Dialog open={open && Boolean(entry)} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          popupDialogContentClass,
          "!fixed !left-1/2 !top-1/2 !z-50 !-translate-x-1/2 !-translate-y-1/2 !overflow-hidden !border-0 !bg-background !p-0 shadow-xl",
          BUSINESS_CATALOGUE_PRODUCT_DIALOG_SHELL_RADIUS_CLASS,
          BUSINESS_CATALOGUE_ITEM_DIALOG_WIDTH_CLASS,
          "!h-auto !max-h-[min(92vh,calc(100vh-1rem))]",
        )}
      >
        <div
          className={cn(
            "flex w-full flex-col overflow-hidden rounded-[inherit]",
            BUSINESS_CATALOGUE_PRODUCT_DIALOG_HEIGHT_CLASS,
          )}
        >
          <DialogTitle className="sr-only">{entry.item.name}</DialogTitle>
          <div className="min-h-0 flex-1 overflow-hidden">
            <BusinessCatalogueItemDetailView
              entry={entry}
              slug={slug}
              businessName={businessName}
              business={business}
              formatCategory={formatCategory}
              onSellerLinkClick={() => onOpenChange(false)}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
