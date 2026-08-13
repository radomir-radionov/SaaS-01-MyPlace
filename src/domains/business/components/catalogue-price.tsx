import {
  BYN_CURRENCY_SYMBOL_FALLBACK,
  formatCataloguePriceParts,
} from "@/domains/business/components/business-catalogue-utils";
import { isCatalogItemOnSale } from "@/domains/business/lib/catalog-sale";
import type { CatalogCurrencyCode } from "@/domains/business/lib/catalog-currencies";
import { cn } from "@/shared/lib/utils";

type CataloguePriceProps = Readonly<{
  price: string;
  compareAtPrice?: string | null;
  emptyLabel: string;
  locale?: string;
  currency?: CatalogCurrencyCode;
  className?: string;
}>;

function PriceAmount({
  amount,
  currency,
  symbol,
}: Readonly<{
  amount: string;
  currency: CatalogCurrencyCode;
  symbol: string;
}>) {
  return (
    <>
      <span>{amount}</span>
      {currency === "BYN" ? (
        <span className="catalog-byn-sign" aria-hidden="true" />
      ) : (
        <span>{symbol}</span>
      )}
    </>
  );
}

/** Catalogue price: amount first, then currency (official 2026 BYN glyph when BYN). */
export function CataloguePrice({
  price,
  compareAtPrice,
  emptyLabel,
  locale = "en-US",
  currency,
  className,
}: CataloguePriceProps) {
  const parts = formatCataloguePriceParts(price, locale, currency);
  if (!parts) {
    return <span className={className}>{emptyLabel}</span>;
  }

  const onSale = isCatalogItemOnSale(price, compareAtPrice);
  const wasParts =
    onSale && compareAtPrice
      ? formatCataloguePriceParts(compareAtPrice, locale, currency)
      : null;

  const currentLabel =
    parts.currency === "BYN"
      ? `${parts.amount} ${BYN_CURRENCY_SYMBOL_FALLBACK}`
      : `${parts.amount} ${parts.symbol}`;
  const wasLabel =
    wasParts == null
      ? null
      : wasParts.currency === "BYN"
        ? `${wasParts.amount} ${BYN_CURRENCY_SYMBOL_FALLBACK}`
        : `${wasParts.amount} ${wasParts.symbol}`;

  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
        onSale && "catalog-price-on-sale",
        className,
      )}
      aria-label={wasLabel ? `${currentLabel}, was ${wasLabel}` : currentLabel}
    >
      {wasParts ? (
        <span
          className="catalog-price-was inline-flex items-center gap-[0.12em] text-[0.55em] font-semibold line-through"
          aria-hidden="true"
        >
          <PriceAmount
            amount={wasParts.amount}
            currency={wasParts.currency}
            symbol={wasParts.symbol}
          />
        </span>
      ) : null}
      <span className={cn("inline-flex items-center gap-[0.12em]", onSale && "catalog-price-now")}>
        <PriceAmount
          amount={parts.amount}
          currency={parts.currency}
          symbol={parts.symbol}
        />
      </span>
    </span>
  );
}
