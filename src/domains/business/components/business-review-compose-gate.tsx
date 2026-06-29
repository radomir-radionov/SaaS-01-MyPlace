"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { BusinessReviewComposeForm } from "@/domains/business/components/business-review-compose-form";
import type { ReviewItemKind } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export type ReviewComposeDock = "inline" | "sticky" | "fixed";

export type BusinessReviewComposeGateProps = Readonly<{
  businessId: number;
  slug: string;
  itemKind?: ReviewItemKind;
  itemId?: number;
  compact?: boolean;
  idPrefix?: string;
  title?: string;
  /** Pin the compose UI so users do not scroll past it. */
  dock?: ReviewComposeDock;
}>;

function ReviewComposeDock({
  dock,
  children,
}: Readonly<{ dock: ReviewComposeDock; children: ReactNode }>) {
  if (dock === "fixed") {
    return (
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t border-brand-border bg-brand-surface/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur",
          "supports-[padding:max(0px)]:pb-[max(0px,env(safe-area-inset-bottom))]",
        )}
      >
        <div className="mx-auto w-full min-w-0 max-w-app px-2.5 min-[375px]:px-4 sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12">
          {children}
        </div>
      </div>
    );
  }

  if (dock === "sticky") {
    return (
      <div className="sticky bottom-0 z-20 shrink-0 border-t border-brand-border bg-brand-surface shadow-[0_-6px_16px_rgba(15,23,42,0.06)]">
        {children}
      </div>
    );
  }

  return <>{children}</>;
}

export function BusinessReviewComposeGate({
  businessId,
  slug,
  itemKind,
  itemId,
  compact = false,
  idPrefix = "review",
  title,
  dock = "inline",
}: BusinessReviewComposeGateProps) {
  const t = useTranslations("business.reviews");
  const { isLoading, canSubmitReview: allowReview, isGuest, user } =
    useConsumerAccess();
  const isDocked = dock !== "inline";
  const useCompact = compact || isDocked;
  const authorDisplayName = user ? getProfileDisplayName(user) : undefined;

  const dockPaddingClassName = isDocked
    ? "px-0 py-2 min-[375px]:py-3"
    : undefined;

  if (isLoading) {
    const skeleton = (
      <div
        aria-busy="true"
        className={cn(
          "rounded-lg border border-dashed border-brand-border bg-muted/20 px-4 py-5",
          isDocked && "rounded-none border-0 bg-transparent px-0 py-0",
        )}
      >
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    );

    return isDocked ? (
      <ReviewComposeDock dock={dock}>{skeleton}</ReviewComposeDock>
    ) : (
      skeleton
    );
  }

  if (allowReview) {
    const form = (
      <>
        {title && !useCompact ? (
          <h3 className="mb-4 text-lg font-semibold text-brand-text">{title}</h3>
        ) : null}
        <BusinessReviewComposeForm
          businessId={businessId}
          slug={slug}
          itemKind={itemKind}
          itemId={itemId}
          compact={useCompact}
          idPrefix={idPrefix}
          authorDisplayName={authorDisplayName}
          showHeading={useCompact && isDocked}
        />
      </>
    );

    return isDocked ? (
      <ReviewComposeDock dock={dock}>
        <div className={dockPaddingClassName}>{form}</div>
      </ReviewComposeDock>
    ) : (
      form
    );
  }

  const blockedMessage = isGuest
    ? t("signInToReview")
    : t("reviewsNotAllowedAdmin");

  const blockedCta = isGuest
    ? { href: "/sign-in" as const, label: t("signInToReviewCta") }
    : null;

  const blocked = (
    <div
      className={cn(
        "rounded-lg border border-dashed border-brand-border bg-muted/30 px-4 py-5 text-sm",
        isDocked && "rounded-none border-0 bg-transparent px-0 py-0",
      )}
    >
      {title && !useCompact ? (
        <h3 className="mb-2 font-semibold text-brand-text">{title}</h3>
      ) : null}
      <p className="text-xs text-brand-muted min-[375px]:text-sm">{blockedMessage}</p>
      {blockedCta ? (
        <Button variant="default" size="sm" className="mt-2 h-8 min-[375px]:mt-3" asChild>
          <Link href={blockedCta.href}>{blockedCta.label}</Link>
        </Button>
      ) : null}
    </div>
  );

  return isDocked ? (
    <ReviewComposeDock dock={dock}>
      <div className={dockPaddingClassName}>{blocked}</div>
    </ReviewComposeDock>
  ) : (
    blocked
  );
}
