"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Check, Crown, Loader2, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";

import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type PricingCardTier = "free" | "pro";

const TIER_ICONS: Record<SubscriptionTier, typeof Sparkles> = {
  free: Sparkles,
  pro: Zap,
  pro_plus: Crown,
};

function isPricingCardCurrent(
  cardTier: PricingCardTier,
  subscriptionTier: SubscriptionTier,
): boolean {
  if (subscriptionTier === "pro_plus") return false;
  return subscriptionTier === cardTier;
}

type PricingCardProps = Readonly<{
  title: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  ctaVariant?: "default" | "outline";
  isPopular?: boolean;
  mostPopularLabel?: string;
  isCurrent?: boolean;
  currentBadgeLabel?: string;
  currentCtaLabel?: string;
  onSelectPlan?: () => void;
  isPlanActionPending?: boolean;
}>;

function PlanTopBadge({ label }: Readonly<{ label: string }>) {
  return (
    <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-sm font-bold text-primary-foreground shadow-lg">
      {label}
    </div>
  );
}

function PricingCard({
  title,
  price,
  period = "",
  description,
  features,
  cta,
  ctaVariant = "default",
  isPopular = false,
  mostPopularLabel,
  isCurrent = false,
  currentBadgeLabel,
  currentCtaLabel,
  onSelectPlan,
  isPlanActionPending = false,
}: PricingCardProps) {
  const topBadgeLabel = isCurrent
    ? currentBadgeLabel
    : isPopular
      ? mostPopularLabel
      : null;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-card p-8",
        isCurrent
          ? "border-primary/50 shadow-md ring-1 ring-primary/20"
          : isPopular && !isCurrent
            ? "z-10 scale-105 border-primary shadow-xl"
            : "shadow-sm",
      )}
    >
      {topBadgeLabel ? <PlanTopBadge label={topBadgeLabel} /> : null}

      <div className="mb-8">
        <h3 className="mb-2 text-2xl font-bold">{title}</h3>
        <div className="mb-4 flex items-baseline gap-1">
          <span className="text-4xl font-bold">{price}</span>
          {period ? (
            <span className="text-muted-foreground">{period}</span>
          ) : null}
        </div>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <ul className="mb-8 flex-1 space-y-4">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm">
            <Check
              className="mt-0.5 size-4 shrink-0 text-primary"
              strokeWidth={2.5}
              aria-hidden
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {isCurrent ? (
        <Button
          type="button"
          variant={ctaVariant}
          className="h-12 w-full rounded-full text-lg"
          disabled
        >
          {currentCtaLabel}
        </Button>
      ) : onSelectPlan ? (
        <Button
          type="button"
          variant={ctaVariant}
          className={cn(
            "h-12 w-full rounded-full text-lg",
            ctaVariant === "default" && "bg-primary hover:bg-primary/90",
          )}
          disabled={isPlanActionPending}
          onClick={onSelectPlan}
        >
          {isPlanActionPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
              {cta}
            </>
          ) : (
            cta
          )}
        </Button>
      ) : (
        <Link href="/sign-up">
          <Button
            variant={ctaVariant}
            className={cn(
              "h-12 w-full rounded-full text-lg",
              ctaVariant === "default" && "bg-primary hover:bg-primary/90",
            )}
          >
            {cta}
          </Button>
        </Link>
      )}
    </div>
  );
}

function PricingCurrentPlanBanner({
  tier,
}: Readonly<{ tier: SubscriptionTier }>) {
  const t = useTranslations("pricing");
  const tPlans = useTranslations("dashboard.profile.plans");
  const Icon = TIER_ICONS[tier];

  return (
    <div className="mb-8 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 via-background to-muted/40 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Icon className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium text-muted-foreground">
              {t("currentPlan.bannerLabel")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xl font-bold tracking-tight">
                {tPlans(`tiers.${tier}.name`)}
              </p>
              <Badge
                variant="outline"
                className="rounded-full border-primary/30 bg-primary/10 text-primary"
              >
                {tPlans("currentBadge")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {tPlans(`tiers.${tier}.subtitle`)}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground sm:max-w-xs sm:text-right">
          {t("currentPlan.manageHint")}
        </p>
      </div>
    </div>
  );
}

export function PricingPlansSection() {
  const t = useTranslations("pricing");
  const tProfile = useTranslations("dashboard.profile");
  const { data: user, isLoading } = useCurrentUser();
  const updateProfile = useUpdateProfile();

  const [plansOpen, setPlansOpen] = React.useState(false);
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(null);
  const [pendingCard, setPendingCard] = React.useState<PricingCardTier | null>(null);

  const subscriptionTier = resolveSubscriptionTier(user);
  const isSignedIn = user != null;

  const freeFeatures = [
    t("cards.free.features.f1"),
    t("cards.free.features.f2"),
    t("cards.free.features.f3"),
    t("cards.free.features.f4"),
    t("cards.free.features.f5"),
    t("cards.free.features.f6"),
    t("cards.free.features.f7"),
  ];

  const proFeatures = [
    t("cards.pro.features.f1"),
    t("cards.pro.features.f2"),
    t("cards.pro.features.f3"),
    t("cards.pro.features.f4"),
    t("cards.pro.features.f5"),
    t("cards.pro.features.f6"),
    t("cards.pro.features.f7"),
  ];

  function handlePlansOpenChange(open: boolean) {
    setPlansOpen(open);
    if (!open) setPendingTier(null);
  }

  function handleSelectPlanTier(tier: SubscriptionTier) {
    if (tier === subscriptionTier) return;
    setPendingTier(tier);
    updateProfile.mutate(
      { subscriptionTier: tier },
      {
        onSuccess: () => {
          toast.success(tProfile("plans.saveSuccess"));
          setPlansOpen(false);
          setPendingTier(null);
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : tProfile("saveError"));
          setPendingTier(null);
        },
      },
    );
  }

  function handleCardAction(cardTier: PricingCardTier) {
    if (!isSignedIn) return;

    if (subscriptionTier === "pro_plus") {
      setPlansOpen(true);
      return;
    }

    if (cardTier === subscriptionTier) return;

    setPendingCard(cardTier);
    updateProfile.mutate(
      { subscriptionTier: cardTier },
      {
        onSuccess: () => {
          toast.success(tProfile("plans.saveSuccess"));
          setPendingCard(null);
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : tProfile("saveError"));
          setPendingCard(null);
        },
      },
    );
  }

  const showCurrentBanner = isSignedIn && !isLoading;
  const showProPopular = !isSignedIn || subscriptionTier === "free";

  return (
    <>
      {showCurrentBanner ? (
        <PricingCurrentPlanBanner tier={subscriptionTier} />
      ) : null}

      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
        <PricingCard
          title={t("cards.free.title")}
          price={t("cards.free.price")}
          description={t("cards.free.description")}
          features={freeFeatures}
          cta={t("cards.free.cta")}
          ctaVariant="outline"
          isCurrent={isSignedIn && isPricingCardCurrent("free", subscriptionTier)}
          currentBadgeLabel={t("currentPlan.cardBadge")}
          currentCtaLabel={t("currentPlan.cardCta")}
          onSelectPlan={isSignedIn ? () => handleCardAction("free") : undefined}
          isPlanActionPending={updateProfile.isPending && pendingCard === "free"}
        />
        <PricingCard
          title={t("cards.pro.title")}
          price={t("cards.pro.price")}
          period={t("cards.pro.period")}
          description={t("cards.pro.description")}
          isPopular={showProPopular}
          mostPopularLabel={t("cards.pro.mostPopular")}
          features={proFeatures}
          cta={t("cards.pro.cta")}
          ctaVariant="default"
          isCurrent={isSignedIn && isPricingCardCurrent("pro", subscriptionTier)}
          currentBadgeLabel={t("currentPlan.cardBadge")}
          currentCtaLabel={t("currentPlan.cardCta")}
          onSelectPlan={isSignedIn ? () => handleCardAction("pro") : undefined}
          isPlanActionPending={updateProfile.isPending && pendingCard === "pro"}
        />
      </div>

      {isSignedIn ? (
        <ProfileSubscriptionPlansDialog
          open={plansOpen}
          onOpenChange={handlePlansOpenChange}
          currentTier={subscriptionTier}
          onSelectTier={handleSelectPlanTier}
          isPending={updateProfile.isPending}
          pendingTier={pendingTier}
        />
      ) : null}
    </>
  );
}
