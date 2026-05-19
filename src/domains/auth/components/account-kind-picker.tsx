"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/shared/lib/utils";

export type AccountKind = "client" | "owner";

type AccountKindPickerProps = {
  value: AccountKind;
  onChange: (value: AccountKind) => void;
  disabled?: boolean;
  name?: string;
  /** Hide the built-in legend when the parent already shows a section title. */
  hideLegend?: boolean;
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
  hideLegend = false,
}: AccountKindPickerProps) {
  const t = useTranslations("Auth");

  return (
    <fieldset className={cn("space-y-2", hideLegend && "space-y-0")} disabled={disabled}>
      {hideLegend ? null : (
        <legend className="text-sm font-medium">{t("accountKindLegend")}</legend>
      )}
      <div
        className="flex w-full gap-1.5"
        role="radiogroup"
        aria-label={t("accountKindLegend")}
      >
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex h-9 flex-1 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors",
              disabled
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer",
              value === option.value
                ? "border-primary bg-primary text-primary-foreground"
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
