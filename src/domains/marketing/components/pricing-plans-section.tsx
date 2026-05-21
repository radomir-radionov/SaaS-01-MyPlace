"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import { canSubscribe } from "@/domains/auth/user-role";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type PricingCardTier = "free" | "pro";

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

function PlanTopBadge({
  label,
  emphasis = "gradient",
}: Readonly<{ label: string; emphasis?: "gradient" | "muted" }>) {
  return (
    <div
      className={cn(
        "absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-1 text-sm font-bold shadow-sm",
        emphasis === "gradient"
          ? "brand-cta-gradient shadow-lg"
          : "border border-border bg-muted text-muted-foreground",
      )}
    >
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

  /** Only the promoted upgrade target gets the magenta ring — not the current plan card. */
  const useGradientBorder = isPopular && !isCurrent;

  const cardContent = (
    <>
      {topBadgeLabel ? (
        <PlanTopBadge
          label={topBadgeLabel}
          emphasis={isCurrent ? "muted" : "gradient"}
        />
      ) : null}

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
              className="mt-0.5 size-4 shrink-0 text-price"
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
          variant={ctaVariant === "default" ? "gradient" : ctaVariant}
          className="h-12 w-full text-lg"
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
            variant={ctaVariant === "default" ? "gradient" : ctaVariant}
            className="h-12 w-full text-lg"
          >
            {cta}
          </Button>
        </Link>
      )}
    </>
  );

  if (useGradientBorder) {
    return (
      <div
        className={cn(
          "relative z-10 scale-105 rounded-2xl brand-cta-gradient-border",
        )}
      >
        <div className="relative flex flex-col rounded-[calc(1rem-2px)] bg-card p-8">
          {cardContent}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col rounded-2xl border border-border bg-card p-8 shadow-sm">
      {cardContent}
    </div>
  );
}

export function PricingPlansSection() {
  const t = useTranslations("pricing");
  const tProfile = useTranslations("dashboard.profile");
  const { data: user } = useCurrentUser();
  const updateProfile = useUpdateProfile();

  const [plansOpen, setPlansOpen] = React.useState(false);
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(null);
  const [pendingCard, setPendingCard] = React.useState<PricingCardTier | null>(null);

  const subscriptionTier = resolveSubscriptionTier(user);
  const isSignedIn = user != null;
  const allowSubscribe = canSubscribe(user);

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
    if (!allowSubscribe) {
      toast.error(tProfile("subscriptionClientOnly"));
      return;
    }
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
    if (!allowSubscribe) {
      toast.error(tProfile("subscriptionClientOnly"));
      return;
    }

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

  const showProPopular = !isSignedIn || subscriptionTier === "free";

  return (
    <>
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
          onSelectPlan={
            allowSubscribe ? () => handleCardAction("free") : undefined
          }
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
          onSelectPlan={
            allowSubscribe ? () => handleCardAction("pro") : undefined
          }
          isPlanActionPending={updateProfile.isPending && pendingCard === "pro"}
        />
      </div>

      {allowSubscribe ? (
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
