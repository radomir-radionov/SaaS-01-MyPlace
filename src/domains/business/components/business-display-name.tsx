"use client";

import { isSharedDemoPageSlug } from "@/domains/business/demo-pages";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";

type BusinessDisplayNameProps = Readonly<{
  name: string;
  slug: string;
  className?: string;
  suffixClassName?: string;
}>;

export function BusinessDisplayName({
  name,
  slug,
  className,
  suffixClassName,
}: BusinessDisplayNameProps) {
  const t = useTranslations("business");
  const showDemoLabel = isSharedDemoPageSlug(slug);

  return (
    <span className={className}>
      {name}
      {showDemoLabel ? (
        <span
          className={cn(
            "font-normal text-muted-foreground",
            suffixClassName,
          )}
        >
          {" "}
          {t("demoVersionLabel")}
        </span>
      ) : null}
    </span>
  );
}
