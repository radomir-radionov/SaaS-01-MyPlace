"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import { useResolvedCatalogItemKeys } from "@/domains/business/hooks/use-resolved-catalog-item-keys";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { ConsumerCatalogItemRow } from "@/domains/business/components/consumer-catalog-item-row";
import { ConsumerSavedNav } from "@/domains/business/components/consumer-saved-nav";
import { useBusinessById } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";

function CartBusinessGroup({
  businessId,
  items,
  onRemove,
}: Readonly<{
  businessId: number;
  items: CatalogueItem[];
  onRemove: (entry: CatalogueItem) => void;
}>) {
  const t = useTranslations("dashboard.consumer.cart");
  const { data: business, isLoading } = useBusinessById(businessId);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground">
        {isLoading ? (
          <span className="text-muted-foreground">{t("loading")}</span>
        ) : business ? (
          <Link
            href={`/business/${business.slug}`}
            className="hover:text-neutral-700"
          >
            {business.name}
          </Link>
        ) : (
          t("unknownBusiness")
        )}
      </h2>
      <ul className="flex flex-col gap-3">
        {items.map((entry) => (
          <li key={`${entry.kind}-${entry.item.id}`}>
            <ConsumerCatalogItemRow
              entry={entry}
              onRemove={() => onRemove(entry)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ConsumerCartPageClient() {
  const t = useTranslations("dashboard.consumer.cart");
  const tBusiness = useTranslations("business");
  const access = useConsumerAccess();
  const clientCart = useClientCart();
  const { entries, isLoading } = useResolvedCatalogItemKeys(
    access.canAddToCart ? clientCart.itemKeys : [],
  );

  const grouped = useMemo(() => groupEntriesByBusiness(entries), [entries]);

  const notifyComingSoon = useCallback(() => {
    toast.info(tBusiness("comingSoon"));
  }, [tBusiness]);

  const handleCheckout = useCallback(() => {
    notifyComingSoon();
    clientCart.clearCart();
  }, [clientCart, notifyComingSoon]);

  const handleRemove = useCallback(
    (entry: CatalogueItem) => {
      clientCart.removeFromCart(entry);
      toast.success(t("removed"));
    },
    [clientCart, t],
  );

  if (access.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader title={t("title")} description={t("guestDescription")} />
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </div>
    );
  }

  if (!access.canAddToCart) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader title={t("title")} description={t("notAvailableDescription")} />
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <ConsumerSavedNav />
      <PageHeader title={t("title")} description={t("description")} />

      {clientCart.itemKeys.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span>{t("loading")}</span>
        </div>
      ) : entries.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("staleDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-8">
            {grouped.map((group) => (
              <CartBusinessGroup
                key={group.businessId}
                businessId={group.businessId}
                items={group.items}
                onRemove={handleRemove}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-6">
            <Button
              type="button"
              size="lg"
              className="min-w-[9.5rem] bg-neutral-900 font-semibold text-white hover:bg-neutral-800"
              onClick={handleCheckout}
            >
              {t("checkout")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

type CartGroup = Readonly<{
  businessId: number;
  items: CatalogueItem[];
}>;

function groupEntriesByBusiness(entries: CatalogueItem[]): CartGroup[] {
  const map = new Map<number, CatalogueItem[]>();
  for (const entry of entries) {
    const id = entry.item.businessId;
    const list = map.get(id) ?? [];
    list.push(entry);
    map.set(id, list);
  }
  return [...map.entries()]
    .map(([businessId, items]) => ({ businessId, items }))
    .sort((a, b) => a.businessId - b.businessId);
}

function PageHeader({
  title,
  description,
}: Readonly<{ title: string; description: string }>) {
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
