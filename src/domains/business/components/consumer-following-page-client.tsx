"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useResolvedFollowedBusinesses } from "@/domains/business/hooks/use-resolved-followed-businesses";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { ConsumerFollowedBusinessRow } from "@/domains/business/components/consumer-followed-business-row";
import { Button } from "@/shared/components/ui/button";

export function ConsumerFollowingPageClient() {
  const t = useTranslations("dashboard.consumer.following");
  const tBusiness = useTranslations("business");
  const access = useConsumerAccess();
  const { followedSlugs, toggleFollow } = useBusinessFollows();
  const { items, isLoading } = useResolvedFollowedBusinesses(
    access.canFollowBusiness ? followedSlugs : [],
  );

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
          {items.map((item) =>
            item.business ? (
              <li key={item.slug}>
                <ConsumerFollowedBusinessRow
                  business={item.business}
                  onUnfollow={() => handleUnfollow(item.slug)}
                />
              </li>
            ) : null,
          )}
        </ul>
      )}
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
