"use client";

import {useTranslations} from "next-intl";

import type {AboutAudience} from "@/domains/marketing/components/about-audience";
import {cn} from "@/shared/lib/utils";

type AboutAudiencePickerProps = Readonly<{
  value: AboutAudience;
  onChange: (audience: AboutAudience) => void;
}>;

export function AboutAudiencePicker({value, onChange}: AboutAudiencePickerProps) {
  const t = useTranslations("about.audience");

  return (
    <div
      className="flex justify-center"
      role="group"
      aria-label={t("switchLabel")}
    >
      <div className="inline-flex rounded-full border bg-muted/60 p-1">
        <AudienceToggle
          selected={value === "client"}
          label={t("client")}
          onClick={() => onChange("client")}
        />
        <AudienceToggle
          selected={value === "owner"}
          label={t("owner")}
          onClick={() => onChange("owner")}
        />
      </div>
    </div>
  );
}

function AudienceToggle({
  selected,
  label,
  onClick,
}: Readonly<{
  selected: boolean;
  label: string;
  onClick: () => void;
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "rounded-full px-4 py-2 text-sm font-medium transition-colors",
        selected
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
