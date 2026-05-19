"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight, Crown, Sparkles, Zap } from "lucide-react";

import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const TIER_VISUALS: Record<
  SubscriptionTier,
  {
    icon: typeof Sparkles;
    card: string;
    iconWrap: string;
    iconClass: string;
    badge: string;
  }
> = {
  free: {
    icon: Sparkles,
    card: "border-border bg-gradient-to-br from-muted/80 via-background to-muted/40",
    iconWrap: "bg-muted text-foreground",
    iconClass: "text-foreground",
    badge: "border-border bg-background/80 text-foreground",
  },
  pro: {
    icon: Zap,
    card: "border-primary/35 bg-gradient-to-br from-primary/15 via-background to-primary/5 shadow-sm shadow-primary/10",
    iconWrap: "bg-primary/15 text-primary",
    iconClass: "text-primary",
    badge: "border-primary/30 bg-primary/10 text-primary",
  },
  pro_plus: {
    icon: Crown,
    card: "border-accent/40 bg-gradient-to-br from-accent/20 via-background to-primary/10 shadow-sm shadow-accent/10",
    iconWrap: "bg-accent/15 text-accent-foreground",
    iconClass: "text-accent-foreground",
    badge: "border-accent/30 bg-accent/10 text-accent-foreground",
  },
};

export type ProfileSubscriptionCardProps = Readonly<{
  tier: SubscriptionTier;
  onChangePlan: () => void;
}>;

export function ProfileSubscriptionCard({
  tier,
  onChangePlan,
}: ProfileSubscriptionCardProps) {
  const t = useTranslations("dashboard.profile");
  const tPlans = useTranslations("dashboard.profile.plans");
  const visuals = TIER_VISUALS[tier];
  const Icon = visuals.icon;
  const isFree = tier === "free";

  return (
    <div className="space-y-4 border-t pt-10">
      <div>
        <h2 className="text-sm font-semibold leading-none">
          {t("subscriptionLabel")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {t("subscriptionDescription")}
        </p>
      </div>

      <div
        className={cn(
          "flex w-full flex-col gap-5 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6",
          visuals.card,
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-xl",
              visuals.iconWrap,
            )}
          >
            <Icon className={cn("size-6", visuals.iconClass)} aria-hidden />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-heading text-xl font-semibold tracking-tight">
                {tPlans(`tiers.${tier}.name`)}
              </p>
              <Badge
                variant="outline"
                className={cn("rounded-full font-medium", visuals.badge)}
              >
                {tPlans("currentBadge")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {tPlans(`tiers.${tier}.subtitle`)}
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              {tPlans(`tiers.${tier}.price`)}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          variant={isFree ? "default" : "outline"}
          className={cn(
            "w-full shrink-0 sm:w-auto",
            isFree && "shadow-md shadow-primary/20",
          )}
          onClick={onChangePlan}
        >
          {isFree ? t("upgradeSubscription") : t("changeSubscription")}
          <ArrowUpRight className="ml-1 size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
