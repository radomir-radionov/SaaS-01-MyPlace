"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceRowClassName,
  formatCataloguePriceDisplay,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  RequestDeliveryIndicator,
  RequestUnreadBadge,
  type RequestDeliveryState,
} from "@/domains/business/components/request-status-badge";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  REQUEST_ROW_THUMBNAIL_SIZE_PX,
  REQUEST_ROW_THUMBNAIL_SIZES,
} from "@/domains/business/lib/request-row-thumbnail-image";
import { useBusinessById, useBusinessReviews } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export const consumerCatalogItemMoreButtonClassName = cn(
  "h-7 shrink-0 rounded-full border border-border/70 px-2.5 text-xs font-medium",
  "bg-muted/45 text-foreground shadow-sm",
  "transition-colors duration-200",
  "hover:bg-white hover:border-border",
  "focus-visible:opacity-100",
);

export type ConsumerCatalogItemRowProps = Readonly<{
  entry: CatalogueItem;
  onRemove?: () => void;
  isSelected?: boolean;
  onSelect?: () => void;
  deliveryState?: RequestDeliveryState;
  deliverySentLabel?: string;
  deliveryReadLabel?: string;
  showUnreadBadge?: boolean;
  unreadBadgeLabel?: string;
  footerAction?: React.ReactNode;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
  density?: "default" | "compact";
}>;

export function ConsumerCatalogItemRow({
  entry,
  onRemove,
  isSelected = false,
  onSelect,
  deliveryState = "none",
  deliverySentLabel = "Sent",
  deliveryReadLabel = "Read",
  showUnreadBadge = false,
  unreadBadgeLabel = "1 new message",
  footerAction,
  priority = false,
  fetchPriority,
  className,
  density = "default",
}: ConsumerCatalogItemRowProps) {
  const t = useTranslations("dashboard.consumer");
  const tBusiness = useTranslations("business");
  const isCompact = density === "compact";
  const { data: business } = useBusinessById(entry.item.businessId);
  const { data: reviewStats } = useBusinessReviews(entry.item.businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
    itemKind: entry.kind,
    itemId: entry.item.id,
  });
  const item = entry.item;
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
      <div
        className={cn(
          "relative shrink-0 self-stretch overflow-hidden rounded-lg bg-neutral-100",
          isCompact ? "h-12 w-12" : "h-full min-h-20 w-20",
        )}
      >
        {item.image ? (
          <CatalogImage
            src={item.image}
            alt=""
            width={REQUEST_ROW_THUMBNAIL_SIZE_PX}
            height={REQUEST_ROW_THUMBNAIL_SIZE_PX}
            sizes={REQUEST_ROW_THUMBNAIL_SIZES}
            fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p
          className={cn(
            catalogPriceRowClassName,
            "font-bold leading-none tracking-tight",
            isCompact ? "text-base" : "text-xl",
          )}
        >
          {formatCataloguePriceDisplay(
            item.price,
            tBusiness("catalogue.priceOnRequest"),
            undefined,
            item.currency,
          )}
        </p>
        <p className={cn("truncate leading-tight", isCompact ? "text-xs" : "text-sm")}>
          {business ? (
            <>
              <BusinessDisplayName
                name={business.name}
                slug={business.slug}
                className="font-semibold text-foreground"
              />
              <span className="px-1 text-neutral-500">/</span>
              <span className="text-neutral-600">{item.name}</span>
            </>
          ) : (
            <span className="font-semibold text-foreground">{item.name}</span>
          )}
        </p>
        {isCompact ? null : (
          <CatalogueItemRating
            averageRating={displayAverageRating}
            reviewCount={displayReviewCount}
            size="sm"
            countDisplay="dot"
            className="mt-0.5"
          />
        )}
        {footerAction ? (
          <div
            className={cn(
              "transition-opacity duration-200",
              isCompact
                ? "mt-0.5"
                : cn(
                    "mt-1",
                    "pointer-events-none opacity-0",
                    "group-hover/request-row:pointer-events-auto group-hover/request-row:opacity-100",
                    "group-focus-within/request-row:pointer-events-auto group-focus-within/request-row:opacity-100",
                    isSelected && "pointer-events-auto opacity-100",
                  ),
            )}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {footerAction}
          </div>
        ) : null}
      </div>
    </>
  );

  const statusIndicator =
    showUnreadBadge ? (
      <RequestUnreadBadge ariaLabel={unreadBadgeLabel} />
    ) : deliveryState !== "none" ? (
      <RequestDeliveryIndicator
        state={deliveryState}
        sentLabel={deliverySentLabel}
        readLabel={deliveryReadLabel}
      />
    ) : null;

  const showRightRail = onRemove != null || statusIndicator != null;

  return (
    <div
      className={cn(
        "group/request-row relative flex rounded-xl border border-border/60 bg-card shadow-sm transition-[background-color,border-color,box-shadow,transform] duration-200",
        isCompact ? "gap-2.5 p-2" : "gap-4 p-3",
        showRightRail && (isCompact ? "pr-10" : "pr-12"),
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
      {showRightRail ? (
        <div
          className={cn(
            "absolute right-3 z-30 flex w-7 flex-col items-center",
            onRemove != null ? "top-2 bottom-3 justify-between" : "bottom-3",
          )}
        >
          {onRemove ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                "size-7 shrink-0 rounded-full",
                "border border-transparent bg-transparent text-muted-foreground shadow-none",
                "opacity-0 transition-all duration-200",
                "hover:border-border hover:bg-background hover:text-foreground hover:shadow-sm hover:ring-1 hover:ring-border/60",
                "focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2",
                "group-hover/request-row:opacity-100 group-focus-within/request-row:opacity-100",
              )}
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
              }}
              aria-label={t("removeItem")}
            >
              <X className="size-4" strokeWidth={2} aria-hidden />
            </Button>
          ) : null}
          {statusIndicator ? (
            <div className="flex shrink-0 items-center justify-center">
              {statusIndicator}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
