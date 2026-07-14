"use client";

import { UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import type { BusinessPublic } from "@/domains/business/schemas";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type ConsumerFollowedBusinessRowProps = Readonly<{
  business: BusinessPublic;
  onUnfollow: () => void;
  className?: string;
}>;

export function ConsumerFollowedBusinessRow({
  business,
  onUnfollow,
  className,
}: ConsumerFollowedBusinessRowProps) {
  const t = useTranslations("dashboard.consumer");
  const categoryLabel = useBusinessCategoryLabel(business.category);
  const heroUrl = business.banner ?? business.logo;
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant="business"
      className="[&_svg]:size-9"
    />
  );

  return (
    <div
      className={cn(
        "flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm",
        className,
      )}
    >
      <Link
        href={`/business/${business.slug}`}
        className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-muted/30"
      >
        {heroUrl ? (
          <CatalogImage
            src={heroUrl}
            alt=""
            width={112}
            height={80}
            sizes="112px"
            className="h-full w-full object-cover"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <Link
          href={`/business/${business.slug}`}
          className="truncate font-semibold text-foreground hover:text-brand-accent"
        >
          <BusinessDisplayName name={business.name} slug={business.slug} />
        </Link>
        {business.category ? (
          <p
            className={cn(
              "truncate text-sm font-medium",
              getBusinessCategoryIconClassName(business.category),
            )}
          >
            {categoryLabel}
          </p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 gap-1.5"
        onClick={onUnfollow}
      >
        <UserMinus className="h-4 w-4" aria-hidden />
        {t("unfollow")}
      </Button>
    </div>
  );
}
