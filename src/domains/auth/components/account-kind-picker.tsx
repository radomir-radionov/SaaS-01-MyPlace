"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/shared/lib/utils";

export type AccountKind = "client" | "owner";

type AccountKindPickerProps = {
  value: AccountKind;
  onChange: (value: AccountKind) => void;
  disabled?: boolean;
  name?: string;
};

const OPTIONS: ReadonlyArray<{
  value: AccountKind;
  labelKey: "accountKindClient" | "accountKindOwner";
}> = [
  { value: "client", labelKey: "accountKindClient" },
  { value: "owner", labelKey: "accountKindOwner" },
];

export function AccountKindPicker({
  value,
  onChange,
  disabled = false,
  name = "accountKind",
}: AccountKindPickerProps) {
  const t = useTranslations("Auth");

  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{t("accountKindLegend")}</legend>
      <div
        className="grid grid-cols-2 gap-2"
        role="radiogroup"
        aria-label={t("accountKindLegend")}
      >
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex items-center justify-center rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
              disabled
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer",
              value === option.value
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-input bg-background hover:bg-muted/50",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              disabled={disabled}
              className="sr-only"
            />
            {t(option.labelKey)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
