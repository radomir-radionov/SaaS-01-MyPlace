"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useBusinessReviews } from "@/domains/business/queries";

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

  const hasRating = data.totalCount > 0 && data.averageRating != null;

  if (!hasRating) {
    return (
      <Link
        href={`/business/${slug}/reviews`}
        className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted"
        aria-label={t("noRatingYet")}
      >
        <Star className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t("noRatingYet")}</span>
      </Link>
    );
  }

  const avg = data.averageRating;
  const formatted =
    Math.abs(avg - Math.round(avg)) < 0.05
      ? String(Math.round(avg))
      : avg.toFixed(1);

  return (
    <Link
      href={`/business/${slug}/reviews`}
      className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted transition-colors hover:text-brand-accent"
    >
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden />
      <span>
        <b className="text-brand-text">{formatted}</b> ({data.totalCount}){" "}
        {t("title")}
      </span>
    </Link>
  );
}
