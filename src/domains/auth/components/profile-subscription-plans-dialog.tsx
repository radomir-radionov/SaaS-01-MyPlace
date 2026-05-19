"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2 } from "lucide-react";

import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

const TIER_ORDER: SubscriptionTier[] = ["free", "pro", "pro_plus"];

function tierRank(tier: SubscriptionTier): number {
  return TIER_ORDER.indexOf(tier);
}

function tierFeatureKeys(tier: SubscriptionTier): readonly string[] {
  switch (tier) {
    case "free":
      return ["feature1", "feature2", "feature3"];
    case "pro":
      return ["feature1", "feature2", "feature3", "feature4"];
    case "pro_plus":
      return ["feature1", "feature2", "feature3", "feature4"];
  }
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] max-w-5xl overflow-y-auto gap-0 p-0 sm:max-w-5xl",
        )}
      >
        <div className="border-b bg-background p-6 pb-4 sm:p-8 sm:pb-6">
          <DialogHeader className="space-y-2 text-center sm:text-center">
            <DialogTitle className="font-heading text-xl sm:text-2xl">
              {t("dialogTitle")}
            </DialogTitle>
            <DialogDescription className="text-base">{t("dialogDescription")}</DialogDescription>
          </DialogHeader>
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-3 sm:gap-4 sm:p-8">
          {TIER_ORDER.map((tier) => {
            const rankDiff = tierRank(tier) - tierRank(currentTier);
            const isCurrent = rankDiff === 0;
            const features = tierFeatureKeys(tier).map((key) =>
              t(`tiers.${tier}.${key}` as Parameters<typeof t>[0]),
            );
            const tierPending = isPending && pendingTier === tier;

            let actionLabel: string;
            let actionVariant: "default" | "outline" | "secondary" = "default";
            let disabled = false;

            if (isCurrent) {
              actionLabel = t("currentPlan");
              actionVariant = "secondary";
              disabled = true;
            } else if (rankDiff > 0) {
              actionLabel = t("choosePlan");
              actionVariant = "default";
            } else {
              actionLabel = t("downgrade");
              actionVariant = "outline";
            }

            return (
              <div
                key={tier}
                className={cn(
                  "flex flex-col rounded-xl border bg-background p-5 shadow-sm",
                  isCurrent && "border-primary/40 bg-muted/40",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-lg font-semibold">
                      {t(`tiers.${tier}.name` as Parameters<typeof t>[0])}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t(`tiers.${tier}.subtitle` as Parameters<typeof t>[0])}
                    </p>
                  </div>
                  {isCurrent ? (
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                      {t("currentBadge")}
                    </span>
                  ) : null}
                </div>
                <p className="mt-4 font-heading text-2xl font-bold">
                  {t(`tiers.${tier}.price` as Parameters<typeof t>[0])}
                </p>
                <ul className="mt-4 flex-1 space-y-2.5 text-sm text-muted-foreground">
                  {features.map((line) => (
                    <li key={line} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  variant={actionVariant}
                  className={cn("mt-6 w-full", isCurrent && "pointer-events-none opacity-80")}
                  disabled={disabled || isPending}
                  onClick={() => onSelectTier(tier)}
                >
                  {tierPending ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                      {t("saving")}
                    </>
                  ) : (
                    actionLabel
                  )}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="border-t bg-muted/30 px-4 py-4 text-center text-xs text-muted-foreground sm:px-8">
          {t("footerNote")}
        </div>
      </DialogContent>
    </Dialog>
  );
}
