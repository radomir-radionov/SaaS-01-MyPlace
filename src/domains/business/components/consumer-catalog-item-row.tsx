"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceCompactClassName,
  formatCataloguePrice,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { useBusinessById } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type ConsumerCatalogItemRowProps = Readonly<{
  entry: CatalogueItem;
  onRemove?: () => void;
  className?: string;
}>;

export function ConsumerCatalogItemRow({
  entry,
  onRemove,
  className,
}: ConsumerCatalogItemRowProps) {
  const t = useTranslations("dashboard.consumer");
  const [imageFailed, setImageFailed] = useState(false);
  const { data: business } = useBusinessById(entry.item.businessId);
  const item = entry.item;
  const showImage = Boolean(item.image) && !imageFailed;
  const kindLabel =
    entry.kind === "service" ? t("itemKindService") : t("itemKindProduct");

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
          <div className="h-full w-full bg-gradient-to-br from-neutral-200 to-neutral-100" />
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
        <p className={catalogPriceCompactClassName}>
          {formatCataloguePrice(item.price, undefined, item.currency)}
        </p>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "relative flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-colors",
        businessHref && "hover:bg-muted/30",
        className,
      )}
    >
      {businessHref ? (
        <Link
          href={businessHref}
          className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
          aria-label={
            business
              ? t("openBusinessPage", { item: item.name, business: business.name })
              : item.name
          }
        />
      ) : null}
      <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 gap-4">
        {rowContent}
      </div>
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative z-10 size-9 shrink-0 self-end rounded-lg text-neutral-500 hover:!bg-destructive/10 hover:!text-destructive focus-visible:ring-destructive/30"
          onClick={onRemove}
          aria-label={t("removeItem")}
        >
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
