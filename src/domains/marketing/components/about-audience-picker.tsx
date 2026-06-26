"use client";

import { useTranslations } from "next-intl";

import type { AboutAudience } from "@/domains/marketing/components/about-audience";
import { SegmentedControl } from "@/shared/components/segmented-control";

type AboutAudiencePickerProps = Readonly<{
  value: AboutAudience;
  onChange: (audience: AboutAudience) => void;
}>;

export function AboutAudiencePicker({ value, onChange }: AboutAudiencePickerProps) {
  const t = useTranslations("about.audience");

  return (
    <div className="flex justify-center px-4 sm:px-0">
      <SegmentedControl
        value={value}
        onChange={onChange}
        options={[
          { value: "client" as const, label: t("client") },
          { value: "owner" as const, label: t("owner") },
        ]}
        ariaLabel={t("switchLabel")}
        controlClassName="border bg-muted/60"
        compact
        className="w-fit max-w-full"
      />
    </div>
  );
}
