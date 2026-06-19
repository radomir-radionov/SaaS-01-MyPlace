"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import { canSubscribe } from "@/domains/auth/user-role";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { useCreateCheckoutSession } from "@/domains/billing/mutations/use-create-checkout-session";
import { useCreatePortalSession } from "@/domains/billing/mutations/use-create-portal-session";
import { Button } from "@/shared/components/ui/button";
import {
  BillingPeriodToggle,
  type BillingPeriod,
} from "@/shared/components/billing-period-toggle";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type PricingCardTier = "free" | "pro";

function isPricingCardCurrent(
  cardTier: PricingCardTier,
  subscriptionTier: SubscriptionTier,
): boolean {
  if (subscriptionTier === "pro_plus") return cardTier === "pro";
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
  ctaHref?: string;
  brandBorder?: boolean;
}>;

function PlanTopBadge({ label }: Readonly<{ label: string }>) {
  return (
    <div className="absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-1 text-sm font-bold brand-cta-gradient shadow-lg">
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
  ctaHref,
  brandBorder = false,
}: PricingCardProps) {
  const topBadgeLabel = isCurrent
    ? currentBadgeLabel
    : isPopular
      ? mostPopularLabel
      : null;

  const useGradientBorder = brandBorder;
  const useEmphasisScale = isPopular && !isCurrent;

  const cardContent = (
    <>
      {topBadgeLabel ? <PlanTopBadge label={topBadgeLabel} /> : null}

      <div className="mb-8">
        <h3 className="mb-2 text-2xl font-bold">{title}</h3>
        <div className="mb-4 flex items-baseline gap-1">
          <span className="catalog-price text-4xl font-bold tabular-nums">{price}</span>
          {period ? (
            <span className="text-muted-foreground">{period}</span>
          ) : null}
        </div>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <ul className="mb-8 min-h-0 flex-1 space-y-4">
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
          variant={ctaVariant === "default" ? "ghost" : ctaVariant}
          className={cn(
            "mt-auto h-12 w-full shrink-0 rounded-full text-lg",
            ctaVariant === "default" && "brand-cta-gradient-current",
          )}
          disabled
        >
          {currentCtaLabel}
        </Button>
      ) : onSelectPlan ? (
        <Button
          type="button"
          variant={ctaVariant === "default" ? "gradient" : ctaVariant}
          className="mt-auto h-12 w-full shrink-0 text-lg"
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
      ) : ctaHref ? (
        <Link href={ctaHref} className="mt-auto block shrink-0">
          <Button
            variant={ctaVariant === "default" ? "gradient" : ctaVariant}
            className="h-12 w-full text-lg"
          >
            {cta}
          </Button>
        </Link>
      ) : null}
    </>
  );

  if (useGradientBorder) {
    return (
      <div
        className={cn(
          "relative z-10 flex h-full flex-col rounded-2xl brand-cta-gradient-border",
          useEmphasisScale && "md:scale-105",
        )}
      >
        <div className="relative flex min-h-full flex-1 flex-col rounded-[calc(1rem-2px)] bg-card p-8">
          {cardContent}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-8 shadow-sm">
      {cardContent}
    </div>
  );
}

const FREE_FEATURE_KEYS = [
  "f1",
  "f2",
  "f3",
  "f4",
  "f5",
  "f6",
  "f7",
  "f8",
  "f9",
] as const;
const PRO_FEATURE_KEYS = ["f1", "f2", "f3", "f4", "f5", "f6", "f7"] as const;

export function PricingPlansSection() {
  const t = useTranslations("pricing");
  const tProfile = useTranslations("dashboard.profile");
  const locale = useLocale() as "en" | "ru";
  const { data: user } = useCurrentUser();
  const checkout = useCreateCheckoutSession();
  const portal = useCreatePortalSession();

  const [pendingCard, setPendingCard] = React.useState<PricingCardTier | null>(null);
  const [billingPeriod, setBillingPeriod] = React.useState<BillingPeriod>("monthly");

  const subscriptionTier = resolveSubscriptionTier(user);
  const isSignedIn = user != null;
  const allowSubscribe = canSubscribe(user);

  const freeFeatures = FREE_FEATURE_KEYS.map((key) =>
    t(`cards.free.features.${key}`),
  );
  const proFeatures = PRO_FEATURE_KEYS.map((key) =>
    t(`cards.pro.features.${key}`),
  );

  function redirectToPaymentProvider(url: string) {
    window.location.assign(url);
  }

  function handleCardAction(cardTier: PricingCardTier) {
    if (!allowSubscribe) return;
    if (cardTier === subscriptionTier) return;

    setPendingCard(cardTier);
    if (cardTier === "pro") {
      checkout.mutate(
        { period: billingPeriod, locale },
        {
          onSuccess: redirectToPaymentProvider,
          onError: (err) => {
            toast.error(err instanceof Error ? err.message : tProfile("saveError"));
            setPendingCard(null);
          },
        },
      );
      return;
    }

    portal.mutate(
      { locale },
      {
        onSuccess: redirectToPaymentProvider,
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : tProfile("saveError"));
          setPendingCard(null);
        },
      },
    );
  }

  const showProPopular = !isSignedIn || subscriptionTier === "free";
  const isProCurrent =
    isSignedIn && isPricingCardCurrent("pro", subscriptionTier);
  const proPrice =
    billingPeriod === "monthly"
      ? t("cards.pro.priceMonthly")
      : t("cards.pro.priceAnnual");

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center gap-5">
      <div className="flex flex-col items-center gap-1.5">
        <BillingPeriodToggle
          value={billingPeriod}
          onChange={setBillingPeriod}
          monthlyLabel={t("billingMonthly")}
          annualLabel={t("billingAnnual")}
        />
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          {t("billingSaveBadge")}
        </span>
      </div>

      <div className="grid w-full gap-8 md:grid-cols-2 md:items-stretch">
      <PricingCard
        title={t("cards.free.title")}
        price={t("cards.free.price")}
        description={t("cards.free.description")}
        features={freeFeatures}
        cta={
          isSignedIn && !isPricingCardCurrent("free", subscriptionTier)
            ? t("currentPlan.cancelPro")
            : t("cards.free.cta")
        }
        ctaVariant="outline"
        isCurrent={isSignedIn && isPricingCardCurrent("free", subscriptionTier)}
        currentBadgeLabel={t("currentPlan.cardBadge")}
        currentCtaLabel={t("currentPlan.cardCta")}
        onSelectPlan={
          allowSubscribe ? () => handleCardAction("free") : undefined
        }
        isPlanActionPending={portal.isPending && pendingCard === "free"}
        ctaHref={!isSignedIn ? "/sign-up" : undefined}
      />
      <PricingCard
        title={t("cards.pro.title")}
        price={proPrice}
        period={t("cards.pro.period")}
        description={t("cards.pro.description")}
        isPopular={showProPopular}
        brandBorder={showProPopular || isProCurrent}
        mostPopularLabel={t("cards.pro.mostPopular")}
        features={proFeatures}
        cta={t("cards.pro.cta")}
        ctaVariant="default"
        isCurrent={isProCurrent}
        currentBadgeLabel={t("currentPlan.cardBadge")}
        currentCtaLabel={t("currentPlan.cardCta")}
        onSelectPlan={
          allowSubscribe ? () => handleCardAction("pro") : undefined
        }
        isPlanActionPending={checkout.isPending && pendingCard === "pro"}
        ctaHref={!isSignedIn ? "/sign-up" : undefined}
      />
      </div>
    </div>
  );
}
