"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useResolvedFollowedBusinesses } from "@/domains/business/hooks/use-resolved-followed-businesses";
import { usePruneStaleFollows } from "@/domains/business/hooks/use-prune-stale-follows";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { ConsumerFollowedBusinessRow } from "@/domains/business/components/consumer-followed-business-row";
import { ConsumerSavedNav } from "@/domains/business/components/consumer-saved-nav";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { UserMinus } from "lucide-react";

export function ConsumerFollowingPageClient() {
  const t = useTranslations("dashboard.consumer.following");
  const tBusiness = useTranslations("business");
  const access = useConsumerAccess();
  const { followedSlugs, toggleFollow } = useBusinessFollows();
  const canResolveFollows = access.canFollowBusiness;
  const { items, isLoading } = useResolvedFollowedBusinesses(
    canResolveFollows ? followedSlugs : [],
  );
  usePruneStaleFollows(followedSlugs, canResolveFollows);

  const handleUnfollow = useCallback(
    (slug: string) => {
      toggleFollow(slug);
      toast.success(tBusiness("toast.followRemoved"));
    },
    [toggleFollow, tBusiness],
  );

  if (access.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader title={t("title")} description={t("guestDescription")} />
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </div>
    );
  }

  if (!access.canFollowBusiness) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader title={t("title")} description={t("notAvailableDescription")} />
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <ConsumerSavedNav />
      <PageHeader title={t("title")} description={t("description")} />

      {followedSlugs.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="outline" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span>{t("loading")}</span>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.slug}>
              {item.business ? (
                <ConsumerFollowedBusinessRow
                  business={item.business}
                  onUnfollow={() => handleUnfollow(item.slug)}
                />
              ) : item.isLoading ? (
                <FollowRowSkeleton />
              ) : (
                <ConsumerFollowedBusinessUnresolvedRow
                  slug={item.slug}
                  label={t("unresolvedBusiness")}
                  onUnfollow={() => handleUnfollow(item.slug)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FollowRowSkeleton() {
  return (
    <div className="flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <Skeleton className="h-20 w-28 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-9 w-24 shrink-0 rounded-md" />
    </div>
  );
}

function ConsumerFollowedBusinessUnresolvedRow({
  slug,
  label,
  onUnfollow,
}: Readonly<{
  slug: string;
  label: string;
  onUnfollow: () => void;
}>) {
  const t = useTranslations("dashboard.consumer");

  return (
    <div className="flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <CatalogMediaPlaceholder
        variant="business"
        className="h-20 w-28 shrink-0 rounded-lg [&_svg]:size-9"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <p className="truncate font-semibold text-foreground">{label}</p>
        <p className="truncate text-sm text-muted-foreground">{slug}</p>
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

function PageHeader({
  title,
  description,
}: Readonly<{ title: string; description: string }>) {
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
