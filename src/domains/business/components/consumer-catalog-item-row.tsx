"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceRowClassName,
  formatCataloguePrice,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  RequestStatusBadge,
  type RequestStatusTone,
} from "@/domains/business/components/request-status-badge";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { useBusinessById } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type ConsumerCatalogItemRowProps = Readonly<{
  entry: CatalogueItem;
  onRemove?: () => void;
  isSelected?: boolean;
  onSelect?: () => void;
  statusLabel?: string;
  statusTone?: RequestStatusTone;
  className?: string;
}>;

export function ConsumerCatalogItemRow({
  entry,
  onRemove,
  isSelected = false,
  onSelect,
  statusLabel,
  statusTone = "neutral",
  className,
}: ConsumerCatalogItemRowProps) {
  const t = useTranslations("dashboard.consumer");
  const [imageFailed, setImageFailed] = useState(false);
  const { data: business } = useBusinessById(entry.item.businessId);
  const item = entry.item;
  const showImage = Boolean(item.image) && !imageFailed;
  const kindLabel =
    entry.kind === "service" ? t("itemKindService") : t("itemKindProduct");
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant={entry.kind === "service" ? "service" : "product"}
      className="[&_svg]:size-9"
    />
  );

  const businessHref = business ? `/business/${business.slug}` : null;
  const rowContent = (
    <>
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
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
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-muted">
          {kindLabel}
        </p>
        <p className="truncate font-semibold text-foreground">{item.name}</p>
        {business ? (
          <p className="truncate text-sm text-neutral-600">{business.name}</p>
        ) : null}
        <p className={catalogPriceRowClassName}>
          {formatCataloguePrice(item.price, undefined, item.currency)}
        </p>
        {statusLabel ? (
          <RequestStatusBadge
            label={statusLabel}
            tone={statusTone}
            className="mt-1"
          />
        ) : null}
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "group/request-row relative flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-colors",
        onRemove && "pr-12",
        !onSelect && businessHref && "hover:bg-muted/30",
        isSelected && "border-brand-border ring-2 ring-brand-border/40",
        className,
      )}
    >
      {onSelect ? (
        <button
          type="button"
          onClick={onSelect}
          aria-current={isSelected ? "true" : undefined}
          className="flex min-w-0 flex-1 gap-4 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
        >
          {rowContent}
        </button>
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
          className="absolute right-2 top-2 z-20 size-8 rounded-lg text-neutral-500 opacity-0 transition-opacity hover:!bg-destructive/10 hover:!text-destructive focus-visible:opacity-100 focus-visible:ring-destructive/30 group-hover/request-row:opacity-100 group-focus-within/request-row:opacity-100"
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
