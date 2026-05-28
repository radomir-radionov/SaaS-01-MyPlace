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
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

const SELECTABLE_TIERS = ["free", "pro"] as const satisfies readonly SubscriptionTier[];

type SelectableTier = (typeof SELECTABLE_TIERS)[number];

type BillingPeriod = "monthly" | "annual";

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

function BillingPeriodToggle({
  value,
  onChange,
  monthlyLabel,
  annualLabel,
}: Readonly<{
  value: BillingPeriod;
  onChange: (value: BillingPeriod) => void;
  monthlyLabel: string;
  annualLabel: string;
}>) {
  return (
    <div
      className="inline-flex rounded-full border border-neutral-200 bg-neutral-100 p-1"
      role="group"
      aria-label={monthlyLabel}
    >
      {(["monthly", "annual"] as const).map((period) => {
        const isActive = value === period;
        const label = period === "monthly" ? monthlyLabel : annualLabel;

        return (
          <button
            key={period}
            type="button"
            aria-pressed={isActive}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-white text-neutral-900 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900",
            )}
            onClick={() => onChange(period)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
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
  onSelectTier: (tier: SubscriptionTier) => void;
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

  React.useEffect(() => {
    if (!open) setBillingPeriod("monthly");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] max-w-2xl overflow-y-auto gap-0 p-0 sm:max-w-2xl",
        )}
      >
        <div className="bg-background px-4 py-4 sm:px-5 sm:py-5">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="font-heading text-lg sm:text-xl">
              {t("dialogTitle")}
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="flex flex-col items-center gap-2 px-4 pb-4 sm:px-5">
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

        <div className="grid items-stretch gap-3 px-4 pb-4 sm:grid-cols-2 sm:gap-4 sm:px-5 sm:pb-5">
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
                <p className="mt-2 font-heading text-xl font-bold tabular-nums text-price">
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
                      isCurrent ? "outline" : rankDiff > 0 ? "gradient" : "outline"
                    }
                    size="default"
                    className={cn(
                      "h-10 w-full text-sm font-medium",
                      isCurrent && "pointer-events-none text-muted-foreground",
                    )}
                    disabled={disabled || isPending}
                    onClick={() => onSelectTier(tier)}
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
      </DialogContent>
    </Dialog>
  );
}
