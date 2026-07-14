"use client";

import {
  isSharedDemoBusinessSlug,
  resolveBusinessDisplayName,
} from "@/domains/business/lib/resolve-business-display-name";
import { cn } from "@/shared/lib/utils";
import { useLocale, useTranslations } from "next-intl";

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
  const locale = useLocale();
  const t = useTranslations("business");
  const showDemoLabel = isSharedDemoBusinessSlug(slug);
  const displayName = resolveBusinessDisplayName({ name, slug }, locale);

  return (
    <span className={className}>
      {displayName}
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
