"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useBusinessReviews } from "@/domains/business/queries";
import { cn } from "@/shared/lib/utils";

export function BusinessProfileRatingStat({
  businessId,
  slug,
}: {
  businessId: number;
  slug: string;
}) {
  const t = useTranslations("business.reviews");
  const { data, isPending } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
  });

  if (isPending || !data) {
    return null;
  }

  const avg = data.averageRating;
  const hasRating = data.totalCount > 0 && avg != null;
  const formatted =
    hasRating && avg != null
      ? Math.abs(avg - Math.round(avg)) < 0.05
        ? String(Math.round(avg))
        : avg.toFixed(1)
      : "0";

  return (
    <Link
      href={`/business/${slug}/reviews`}
      className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted transition-colors hover:text-brand-accent"
      aria-label={`${formatted} out of 5 (${data.totalCount})`}
    >
      <Star
        className={cn(
          "h-4 w-4 shrink-0",
          hasRating && "fill-amber-400 text-amber-400",
        )}
        aria-hidden
      />
      <span>
        <b className="text-brand-text">{formatted}</b> ({data.totalCount}){" "}
        {t("title")}
      </span>
    </Link>
  );
}
