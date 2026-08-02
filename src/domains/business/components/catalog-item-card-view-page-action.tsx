"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type CatalogItemCardViewPageActionProps = Readonly<{
  slug: string;
  className?: string;
  buttonClassName?: string;
}>;

/** Hover overlay at the bottom of the card image; does not affect card layout. */
export function CatalogItemCardViewPageAction({
  slug,
  className,
  buttonClassName,
}: CatalogItemCardViewPageActionProps) {
  const t = useTranslations("home");

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 opacity-0 transition-opacity duration-300",
        "group-hover:pointer-events-auto group-hover:opacity-100",
        "group-focus-within:pointer-events-auto group-focus-within:opacity-100",
        className,
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Button
        asChild
        variant="gradient"
        size="sm"
        className={cn("catalog-card-cta !rounded-full", buttonClassName)}
      >
        <Link href={`/business/${slug}`}>{t("viewPage")}</Link>
      </Button>
    </div>
  );
}
