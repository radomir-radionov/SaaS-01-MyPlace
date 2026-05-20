"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { BusinessReviewComposeForm } from "@/domains/business/components/business-review-compose-form";
import { Button } from "@/shared/components/ui/button";

export type BusinessReviewComposeGateProps = Readonly<{
  businessId: number;
  slug: string;
  compact?: boolean;
  idPrefix?: string;
  title?: string;
}>;

export function BusinessReviewComposeGate({
  businessId,
  slug,
  compact = false,
  idPrefix = "review",
  title,
}: BusinessReviewComposeGateProps) {
  const t = useTranslations("business.reviews");
  const { isLoading, canSubmitReview: allowReview } = useConsumerAccess();

  if (isLoading) {
    return (
      <p className="text-sm text-brand-muted">{t("loading")}</p>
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
          compact={compact}
          idPrefix={idPrefix}
        />
      </>
    );
  }

  return (
    <div className="rounded-lg border border-dashed border-brand-border bg-muted/30 px-4 py-5 text-sm">
      {title ? (
        <h3 className="mb-2 font-semibold text-brand-text">{title}</h3>
      ) : null}
      <p className="text-brand-muted">{t("signInToReview")}</p>
      <Button variant="default" size="sm" className="mt-3" asChild>
        <Link href="/sign-in">{t("signInToReviewCta")}</Link>
      </Button>
    </div>
  );
}
