"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  formatCataloguePriceDisplay,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessById } from "@/domains/business/queries";
import { cn } from "@/shared/lib/utils";

type ConversationRequestedItemStripProps = Readonly<{
  entry: CatalogueItem;
  onOpen: () => void;
  className?: string;
}>;

/** One-line requested item summary for mobile chat headers. */
export function ConversationRequestedItemStrip({
  entry,
  onOpen,
  className,
}: ConversationRequestedItemStripProps) {
  const tBusiness = useTranslations("business");
  const tRequests = useTranslations("dashboard.consumer.requests");
  const { data: business } = useBusinessById(entry.item.businessId);
  const item = entry.item;
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant={entry.kind === "service" ? "service" : "product"}
      className="[&_svg]:size-4"
    />
  );

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full min-w-0 items-center gap-2 rounded-lg bg-muted/45 px-2 py-1.5 text-left transition-colors hover:bg-muted/65",
        className,
      )}
      aria-label={tRequests("viewRequestedItem")}
    >
      <div className="relative size-8 shrink-0 overflow-hidden rounded-md bg-neutral-100">
        {item.image ? (
          <CatalogImage
            src={item.image}
            alt=""
            width={32}
            height={32}
            className="h-full w-full object-cover"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
      </div>
      <span className="min-w-0 flex-1 truncate text-xs leading-tight text-foreground">
        {business ? (
          <>
            <BusinessDisplayName
              name={business.name}
              slug={business.slug}
              className="font-medium"
            />
            <span className="text-muted-foreground"> / {item.name}</span>
          </>
        ) : (
          <span className="font-medium">{item.name}</span>
        )}
      </span>
      <span className="catalog-price shrink-0 text-xs font-semibold tabular-nums">
        {formatCataloguePriceDisplay(
          item.price,
          tBusiness("catalogue.priceOnRequest"),
          undefined,
          item.currency,
        )}
      </span>
      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}
