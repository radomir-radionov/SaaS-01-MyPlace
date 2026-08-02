import {
  BYN_CURRENCY_SYMBOL_FALLBACK,
  formatCataloguePriceParts,
} from "@/domains/business/components/business-catalogue-utils";
import type { CatalogCurrencyCode } from "@/domains/business/lib/catalog-currencies";
import { cn } from "@/shared/lib/utils";

type CataloguePriceProps = Readonly<{
  price: string;
  emptyLabel: string;
  locale?: string;
  currency?: CatalogCurrencyCode;
  className?: string;
}>;

/** Catalogue price: amount first, then currency (official 2026 BYN glyph when BYN). */
export function CataloguePrice({
  price,
  emptyLabel,
  locale = "en-US",
  currency,
  className,
}: CataloguePriceProps) {
  const parts = formatCataloguePriceParts(price, locale, currency);
  if (!parts) {
    return <span className={className}>{emptyLabel}</span>;
  }

  const label =
    parts.currency === "BYN"
      ? `${parts.amount} ${BYN_CURRENCY_SYMBOL_FALLBACK}`
      : `${parts.amount} ${parts.symbol}`;

  return (
    <span
      className={cn("inline-flex items-center gap-[0.12em]", className)}
      aria-label={label}
    >
      <span>{parts.amount}</span>
      {parts.currency === "BYN" ? (
        <span className="catalog-byn-sign" aria-hidden="true" />
      ) : (
        <span>{parts.symbol}</span>
      )}
    </span>
  );
}
