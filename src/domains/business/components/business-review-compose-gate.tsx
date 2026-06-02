"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { BusinessReviewComposeForm } from "@/domains/business/components/business-review-compose-form";
import type { ReviewItemKind } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";

export type BusinessReviewComposeGateProps = Readonly<{
  businessId: number;
  slug: string;
  itemKind?: ReviewItemKind;
  itemId?: number;
  compact?: boolean;
  idPrefix?: string;
  title?: string;
}>;

export function BusinessReviewComposeGate({
  businessId,
  slug,
  itemKind,
  itemId,
  compact = false,
  idPrefix = "review",
  title,
}: BusinessReviewComposeGateProps) {
  const t = useTranslations("business.reviews");
  const { isLoading, canSubmitReview: allowReview, isGuest } =
    useConsumerAccess();

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        className="rounded-lg border border-dashed border-brand-border bg-muted/20 px-4 py-5"
      >
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-20 w-full rounded-md" />
          <div className="flex justify-end">
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (allowReview) {
    return (
      <>
        {title ? (
          <h3 className="mb-4 text-lg font-semibold text-brand-text">{title}</h3>
        ) : null}
        <BusinessReviewComposeForm
          businessId={businessId}
          slug={slug}
          itemKind={itemKind}
          itemId={itemId}
          compact={compact}
          idPrefix={idPrefix}
        />
      </>
    );
  }

  const blockedMessage = isGuest
    ? t("signInToReview")
    : t("reviewsNotAllowedAdmin");

  const blockedCta = isGuest
    ? { href: "/sign-in" as const, label: t("signInToReviewCta") }
    : null;

  return (
    <div className="rounded-lg border border-dashed border-brand-border bg-muted/30 px-4 py-5 text-sm">
      {title ? (
        <h3 className="mb-2 font-semibold text-brand-text">{title}</h3>
      ) : null}
      <p className="text-brand-muted">{blockedMessage}</p>
      {blockedCta ? (
        <Button variant="default" size="sm" className="mt-3" asChild>
          <Link href={blockedCta.href}>{blockedCta.label}</Link>
        </Button>
      ) : null}
    </div>
  );
}
