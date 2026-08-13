"use client";

import { useCallback } from "react";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { DonationCard } from "@/domains/marketing/lib/donation-card";
import { formatDonationCardNumber } from "@/domains/marketing/lib/donation-card";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type DonationCardRowProps = Readonly<{
  bank: string;
  cardNumber: string;
}>;

function DonationCardRow({ bank, cardNumber }: DonationCardRowProps) {
  const t = useTranslations("donation");
  const formatted = formatDonationCardNumber(cardNumber);

  const copyCardNumber = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(cardNumber);
      toast.success(t("cardCopied"));
    } catch {
      toast.error(t("cardCopyFailed"));
    }
  }, [cardNumber, t]);

  return (
    <div className="rounded-lg border border-border/60 bg-background/80 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {bank}
      </p>
      <div className="mt-2 flex items-center justify-center gap-2">
        <p
          className="font-mono text-base font-semibold tracking-wider text-foreground md:text-lg"
          aria-label={`${bank} ${t("cardLabel")}`}
        >
          {formatted}
        </p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          onClick={() => void copyCardNumber()}
          aria-label={t("cardCopyFor", { bank })}
        >
          <Copy className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

type DonationCardsListProps = Readonly<{
  cards: readonly DonationCard[];
  className?: string;
}>;

export function DonationCardsList({ cards, className }: DonationCardsListProps) {
  const t = useTranslations("donation");

  return (
    <div className={cn("w-full space-y-3", className)}>
      {cards.map((card) => (
        <DonationCardRow key={card.number} bank={card.bank} cardNumber={card.number} />
      ))}
      <p className="pt-1 text-center text-xs text-muted-foreground">{t("cardHint")}</p>
    </div>
  );
}
