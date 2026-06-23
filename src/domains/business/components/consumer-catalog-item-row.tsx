"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceRowClassName,
  formatCataloguePriceDisplay,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  RequestStatusBadge,
  type RequestStatusTone,
} from "@/domains/business/components/request-status-badge";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { useBusinessById, useBusinessReviews } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type ConsumerCatalogItemRowProps = Readonly<{
  entry: CatalogueItem;
  onRemove?: () => void;
  isSelected?: boolean;
  onSelect?: () => void;
  statusLabel?: string;
  statusTone?: RequestStatusTone;
  footerAction?: React.ReactNode;
  className?: string;
}>;

export function ConsumerCatalogItemRow({
  entry,
  onRemove,
  isSelected = false,
  onSelect,
  statusLabel,
  statusTone = "neutral",
  footerAction,
  className,
}: ConsumerCatalogItemRowProps) {
  const t = useTranslations("dashboard.consumer");
  const tBusiness = useTranslations("business");
  const [imageFailed, setImageFailed] = useState(false);
  const { data: business } = useBusinessById(entry.item.businessId);
  const { data: reviewStats } = useBusinessReviews(entry.item.businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
    itemKind: entry.kind,
    itemId: entry.item.id,
  });
  const item = entry.item;
  const showImage = Boolean(item.image) && !imageFailed;
  const hasItemRating = item.averageRating != null && item.reviewCount > 0;
  const statsAverageRating = reviewStats?.averageRating ?? null;
  const statsReviewCount = reviewStats?.totalCount ?? 0;
  const hasStatsRating = statsAverageRating != null && statsReviewCount > 0;
  const displayAverageRating = hasItemRating
    ? item.averageRating
    : hasStatsRating
      ? statsAverageRating
    : null;
  const displayReviewCount = hasItemRating
    ? item.reviewCount
    : hasStatsRating
      ? statsReviewCount
    : item.reviewCount;
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant={entry.kind === "service" ? "service" : "product"}
      className="[&_svg]:size-9"
    />
  );

  const businessHref = business ? `/business/${business.slug}` : null;
  const rowContent = (
    <>
      <div className="relative h-full min-h-20 w-20 shrink-0 self-stretch overflow-hidden rounded-lg bg-neutral-100">
        {showImage && item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          imageFallback
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p
          className={cn(
            catalogPriceRowClassName,
            "text-xl font-bold leading-none tracking-tight",
          )}
        >
          {formatCataloguePriceDisplay(
            item.price,
            tBusiness("catalogue.priceOnRequest"),
            undefined,
            item.currency,
          )}
        </p>
        <p className="truncate text-sm leading-tight">
          {business ? (
            <>
              <span className="font-semibold text-foreground">{business.name}</span>
              <span className="px-1 text-neutral-500">/</span>
              <span className="text-neutral-600">{item.name}</span>
            </>
          ) : (
            <span className="font-semibold text-foreground">{item.name}</span>
          )}
        </p>
        <CatalogueItemRating
          averageRating={displayAverageRating}
          reviewCount={displayReviewCount}
          size="sm"
          countDisplay="dot"
          className="mt-0.5"
        />
        {footerAction ? (
          <div
            className="mt-1"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {footerAction}
          </div>
        ) : null}
      </div>
      {statusLabel ? (
        <RequestStatusBadge
          label={statusLabel}
          tone={statusTone}
          className="absolute bottom-3 right-3 z-20"
        />
      ) : null}
    </>
  );

  return (
    <div
      className={cn(
        "group/request-row relative flex gap-4 rounded-xl border border-border/60 bg-card p-3 shadow-sm transition-[background-color,border-color,box-shadow,transform] duration-200",
        onRemove && "pr-12",
        onSelect &&
          "cursor-pointer hover:-translate-y-px hover:border-border hover:bg-muted/40 hover:shadow-md",
        !onSelect && businessHref && "hover:bg-muted/30",
        isSelected && "border-foreground/25 bg-muted/80 shadow-md ring-2 ring-foreground/15",
        className,
      )}
    >
      {onSelect ? (
        <div
          role="button"
          tabIndex={0}
          onClick={onSelect}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect();
            }
          }}
          aria-current={isSelected ? "true" : undefined}
          className="flex min-w-0 flex-1 gap-4 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
        >
          {rowContent}
        </div>
      ) : (
        <>
          {businessHref ? (
            <Link
              href={businessHref}
              className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
              aria-label={
                business
                  ? t("openBusinessPage", {
                      item: item.name,
                      business: business.name,
                    })
                  : item.name
              }
            />
          ) : null}
          <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 gap-4">
            {rowContent}
          </div>
        </>
      )}
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-3 top-2 z-30 size-7 rounded-full border border-border/70 bg-background/90 text-muted-foreground opacity-0 shadow-sm backdrop-blur transition-[opacity,background-color,color] hover:!bg-destructive/10 hover:!text-destructive focus-visible:opacity-100 focus-visible:ring-destructive/30 group-hover/request-row:opacity-100 group-focus-within/request-row:opacity-100"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          aria-label={t("removeItem")}
        >
          <X className="size-4" strokeWidth={2} aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
