"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2 } from "lucide-react";

import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  BillingPeriodToggle,
  type BillingPeriod,
} from "@/shared/components/billing-period-toggle";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const SELECTABLE_TIERS = ["free", "pro"] as const satisfies readonly SubscriptionTier[];

type SelectableTier = (typeof SELECTABLE_TIERS)[number];

function normalizeTier(tier: SubscriptionTier): SelectableTier {
  return tier === "pro_plus" ? "pro" : tier;
}

function tierRank(tier: SubscriptionTier): number {
  return SELECTABLE_TIERS.indexOf(normalizeTier(tier));
}

function tierFeatureKeys(tier: SelectableTier): readonly string[] {
  switch (tier) {
    case "free":
      return [
        "feature1",
        "feature2",
        "feature3",
        "feature4",
        "feature5",
        "feature6",
        "feature7",
        "feature8",
        "feature9",
      ];
    case "pro":
      return [
        "feature1",
        "feature2",
        "feature3",
        "feature4",
        "feature5",
        "feature6",
        "feature7",
      ];
  }
}

function tierPriceLabel(
  tier: SelectableTier,
  billingPeriod: BillingPeriod,
  t: ReturnType<typeof useTranslations<"dashboard.profile.plans">>,
): string {
  if (tier === "free") {
    return t("tiers.free.price");
  }

  return billingPeriod === "monthly"
    ? t("tiers.pro.priceMonthly")
    : t("tiers.pro.priceAnnual");
}

export type ProfileSubscriptionPlansDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentTier: SubscriptionTier;
  onSelectTier: (tier: SubscriptionTier, billingPeriod: BillingPeriod) => void;
  isPending: boolean;
  pendingTier: SubscriptionTier | null;
}>;

export function ProfileSubscriptionPlansDialog({
  open,
  onOpenChange,
  currentTier,
  onSelectTier,
  isPending,
  pendingTier,
}: ProfileSubscriptionPlansDialogProps) {
  const t = useTranslations("dashboard.profile.plans");
  const [billingPeriod, setBillingPeriod] = React.useState<BillingPeriod>("monthly");

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next) setBillingPeriod("monthly");
      onOpenChange(next);
    },
    [onOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] max-w-2xl sm:max-w-2xl sm:rounded-xl",
          popupDialogContentClass,
        )}
      >
        <DialogHeader className={popupDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle className="font-heading text-lg sm:text-xl">
              {t("dialogTitle")}
            </DialogTitle>
          </DialogTitleRow>
        </DialogHeader>

        <div className={cn(popupDialogBodyClass, "pb-4")}>
          <div className="flex flex-col items-center gap-2">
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

          <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-2 sm:gap-4">
            {SELECTABLE_TIERS.map((tier) => {
              const normalizedCurrent = normalizeTier(currentTier);
              const rankDiff = tierRank(tier) - tierRank(normalizedCurrent);
              const isCurrent = tier === normalizedCurrent;
              const features = tierFeatureKeys(tier).map((key) =>
                t(`tiers.${tier}.${key}` as Parameters<typeof t>[0]),
              );
              const tierPending = isPending && pendingTier === tier;

              let actionLabel: string;
              let disabled = false;

              if (isCurrent) {
                actionLabel = t("currentPlan");
                disabled = true;
              } else if (rankDiff > 0) {
                actionLabel = t("choosePlan");
              } else {
                actionLabel = t("downgrade");
              }

              return (
                <div
                  key={tier}
                  className={cn(
                    "flex h-full flex-col rounded-lg border border-neutral-200 bg-background p-4 shadow-sm",
                    isCurrent && "bg-neutral-50",
                    !isCurrent && rankDiff > 0 && "border-[hsl(var(--logo-from)/0.35)]",
                  )}
                >
                  <div>
                    <p className="font-heading text-base font-semibold">
                      {t(`tiers.${tier}.name` as Parameters<typeof t>[0])}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t(`tiers.${tier}.subtitle` as Parameters<typeof t>[0])}
                    </p>
                  </div>
                  <p className="catalog-price mt-2 font-heading text-xl font-bold tabular-nums">
                    {tierPriceLabel(tier, billingPeriod, t)}
                  </p>
                  <ul className="mt-3 min-h-0 flex-1 space-y-1.5 text-sm text-muted-foreground">
                    {features.map((line) => (
                      <li key={line} className="flex gap-1.5">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-price" aria-hidden />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto w-full shrink-0 pt-4">
                    <Button
                      type="button"
                      variant={
                        isCurrent
                          ? tier === "pro"
                            ? "ghost"
                            : "outline"
                          : rankDiff > 0
                            ? "gradient"
                            : "outline"
                      }
                      size="default"
                      className={cn(
                        "h-10 w-full text-sm font-medium",
                        isCurrent &&
                          tier === "pro" &&
                          "brand-cta-gradient-current pointer-events-none",
                        isCurrent &&
                          tier === "free" &&
                          "pointer-events-none text-muted-foreground",
                      )}
                      disabled={disabled || isPending}
                      onClick={() => onSelectTier(tier, billingPeriod)}
                    >
                      {tierPending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" aria-hidden />
                          {t("saving")}
                        </>
                      ) : (
                        actionLabel
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
