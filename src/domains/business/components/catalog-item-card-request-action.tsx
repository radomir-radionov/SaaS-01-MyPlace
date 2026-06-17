"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type CatalogItemCardRequestActionProps = Readonly<{
  isInRequest: boolean;
  onToggle: () => void;
  className?: string;
}>;

/** Stops card click-through; toggles active request list for a catalogue item. */
export function CatalogItemCardRequestAction({
  isInRequest,
  onToggle,
  className,
}: CatalogItemCardRequestActionProps) {
  const t = useTranslations("business");

  return (
    <div
      className={cn("pt-2", className)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Button
        type="button"
        data-cy="catalog-request-btn"
        variant="gradient"
        size="sm"
        className={cn(
          "catalog-card-cta !rounded-full",
          !isInRequest && "catalog-card-cta-request-inactive",
          isInRequest && "catalog-card-cta-saved",
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        {isInRequest ? (
          t("catalogue.inRequest")
        ) : (
          <span className="catalog-card-cta-request-inactive-label">
            {t("catalogue.addToRequest")}
          </span>
        )}
      </Button>
    </div>
  );
}
