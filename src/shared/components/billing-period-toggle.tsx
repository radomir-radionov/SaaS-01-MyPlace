"use client";

import { SegmentedControl } from "@/shared/components/segmented-control";

export type BillingPeriod = "monthly" | "annual";

type BillingPeriodToggleProps = Readonly<{
  value: BillingPeriod;
  onChange: (value: BillingPeriod) => void;
  monthlyLabel: string;
  annualLabel: string;
  ariaLabel?: string;
}>;

export function BillingPeriodToggle({
  value,
  onChange,
  monthlyLabel,
  annualLabel,
  ariaLabel,
}: BillingPeriodToggleProps) {
  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={[
        { value: "monthly", label: monthlyLabel },
        { value: "annual", label: annualLabel },
      ]}
      ariaLabel={ariaLabel ?? monthlyLabel}
      stretch
      controlClassName="border border-neutral-200"
    />
  );
}
