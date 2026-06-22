"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useBusinessReviews } from "@/domains/business/queries";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export function BusinessProfileRatingStat({
  businessId,
  slug,
}: {
  businessId: number;
  slug: string;
}) {
  const tCatalogue = useTranslations("business.catalogue");
  const { data, isPending, isError } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
  });

  if (isPending) {
    return (
      <span className="flex items-center gap-1.5 text-sm">
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-4 w-16" />
      </span>
    );
  }

  if (isError || !data) {
    return (
      <span className="text-sm font-medium text-brand-muted">
        {tCatalogue("reviewsLoadError")}
      </span>
    );
  }

  const avg = data.averageRating;
  const hasRating = data.totalCount > 0 && avg != null;
  const formatted =
    hasRating && avg != null
      ? Math.abs(avg - Math.round(avg)) < 0.05
        ? String(Math.round(avg))
        : avg.toFixed(1)
      : null;

  if (!hasRating || formatted == null) {
    return (
      <Link
        href={`/business/${slug}/reviews`}
        className="text-sm font-medium text-brand-muted transition-colors hover:text-brand-accent"
      >
        {tCatalogue("noRatingYet")}
      </Link>
    );
  }

  return (
    <Link
      href={`/business/${slug}/reviews`}
      className="flex items-center gap-1.5 text-sm transition-colors hover:text-brand-accent"
      aria-label={`${formatted} out of 5, ${tCatalogue("ratingCount", { count: data.totalCount })}`}
    >
      <Star
        className={cn("h-4 w-4 shrink-0 fill-amber-400 text-amber-400")}
        aria-hidden
      />
      <span className="font-semibold tabular-nums text-brand-text">{formatted}</span>
      <span aria-hidden className="text-brand-muted/70">
        &middot;
      </span>
      <span className="font-medium text-brand-muted">
        {tCatalogue("ratingCount", { count: data.totalCount })}
      </span>
    </Link>
  );
}
