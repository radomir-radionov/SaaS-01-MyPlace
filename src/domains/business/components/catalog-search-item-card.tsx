"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import { formatCataloguePrice } from "@/domains/business/components/business-catalogue-utils";
import { cn } from "@/shared/lib/utils";

type CatalogSearchItemCardProps = Readonly<{
  hit: CatalogSearchServiceHit | CatalogSearchProductHit;
  className?: string;
}>;

export function CatalogSearchItemCard({
  hit,
  className,
}: CatalogSearchItemCardProps) {
  const t = useTranslations("home");
  const [imageFailed, setImageFailed] = useState(false);
  const isService = "service" in hit;
  const item = isService ? hit.service : hit.product;
  const { business } = hit;
  const showImage = Boolean(item.image) && !imageFailed;

  return (
    <Link
      href={`/business/${business.slug}`}
      className={cn(
        "business-card group flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        {showImage && item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-brand-accent/20 via-neutral-100 to-neutral-200" />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
          {item.name}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("fromSeller", { name: business.name })}
        </p>
        <p className="mt-auto text-sm font-medium tabular-nums text-foreground">
          {t("price", {
            price: formatCataloguePrice(item.price) ?? item.price,
          })}
        </p>
        {item.category ? (
          <p className="text-sm text-muted-foreground">{item.category}</p>
        ) : null}
      </div>
    </Link>
  );
}
