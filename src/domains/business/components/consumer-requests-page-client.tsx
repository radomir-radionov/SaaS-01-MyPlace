"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useResolvedCatalogItemKeys } from "@/domains/business/hooks/use-resolved-catalog-item-keys";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { ConsumerCatalogItemRow } from "@/domains/business/components/consumer-catalog-item-row";
import { useBusinessById } from "@/domains/business/queries";
import { useCreateOrOpenConversation } from "@/domains/chat/mutations";
import { ChatApiError } from "@/domains/chat/queries/api-client";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type RequestKindFilter = "all" | "service" | "product";

function RequestsBusinessGroup({
  businessId,
  items,
  onRemove,
  onMessage,
  showMessage,
}: Readonly<{
  businessId: number;
  items: CatalogueItem[];
  onRemove: (entry: CatalogueItem) => void;
  onMessage: (businessId: number) => void;
  showMessage: boolean;
}>) {
  const t = useTranslations("dashboard.consumer.requests");
  const { data: business, isLoading } = useBusinessById(businessId);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
        {showMessage ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onMessage(businessId)}
          >
            {t("messageBusiness")}
          </Button>
        ) : null}
      </div>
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

function KindSegment({
  active,
  onClick,
  label,
}: Readonly<{
  active: boolean;
  onClick: () => void;
  label: string;
}>) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "business-segment-item business-segment-item-compact min-w-0 flex-1 sm:flex-none",
        active ? "business-segment-item-active" : "business-segment-item-inactive",
      )}
    >
      {label}
    </button>
  );
}

export function ConsumerRequestsPageClient() {
  const t = useTranslations("dashboard.consumer.requests");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const clientRequests = useClientRequests();
  const createConversation = useCreateOrOpenConversation();
  const [kindFilter, setKindFilter] = useState<RequestKindFilter>("all");
  const { entries, isLoading } = useResolvedCatalogItemKeys(
    access.canAddToRequest ? clientRequests.itemKeys : [],
  );

  const filteredEntries = useMemo(() => {
    if (kindFilter === "all") return entries;
    return entries.filter((entry) => entry.kind === kindFilter);
  }, [entries, kindFilter]);

  const grouped = useMemo(
    () => groupEntriesByBusiness(filteredEntries),
    [filteredEntries],
  );

  const handleRemove = useCallback(
    (entry: CatalogueItem) => {
      clientRequests.removeFromRequest(entry);
      toast.success(t("removed"));
    },
    [clientRequests, t],
  );

  const handleMessage = useCallback(
    (businessId: number) => {
      if (!access.canSendMessage) {
        toast.error(tBusiness("toast.messageNotAllowed"));
        return;
      }
      createConversation.mutate(
        { businessId },
        {
          onSuccess: (thread) => {
            router.push(`/messages?conversation=${thread.id}`);
          },
          onError: (error) => {
            if (
              error instanceof ChatApiError &&
              error.code === NO_BUSINESS_OWNER_ERROR
            ) {
              toast.error(tBusiness("toast.messageNoOwner"));
              return;
            }
            toast.error(tBusiness("toast.messageOpenError"));
          },
        },
      );
    },
    [access.canSendMessage, createConversation, router, tBusiness],
  );

  const emptyTitle =
    kindFilter === "service"
      ? t("emptyServicesTitle")
      : kindFilter === "product"
        ? t("emptyProductsTitle")
        : t("emptyTitle");

  const emptyDescription =
    kindFilter === "service"
      ? t("emptyServicesDescription")
      : kindFilter === "product"
        ? t("emptyProductsDescription")
        : t("emptyDescription");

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

  if (!access.canAddToRequest) {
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader title={t("title")} description={t("description")} />
        {clientRequests.itemKeys.length > 0 ? (
          <div
            className="business-segmented-control w-full min-w-0 max-w-full sm:w-fit"
            role="tablist"
            aria-label={t("tabsLabel")}
          >
            <KindSegment
              active={kindFilter === "all"}
              onClick={() => setKindFilter("all")}
              label={t("tabs.all")}
            />
            <KindSegment
              active={kindFilter === "service"}
              onClick={() => setKindFilter("service")}
              label={t("tabs.services")}
            />
            <KindSegment
              active={kindFilter === "product"}
              onClick={() => setKindFilter("product")}
              label={t("tabs.products")}
            />
          </div>
        ) : null}
      </div>

      {clientRequests.itemKeys.length === 0 ? (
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
      ) : filteredEntries.length === 0 ? (
        <ConsumerSavedEmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <RequestsBusinessGroup
              key={group.businessId}
              businessId={group.businessId}
              items={group.items}
              onRemove={handleRemove}
              onMessage={handleMessage}
              showMessage={access.canSendMessage}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type RequestGroup = Readonly<{
  businessId: number;
  items: CatalogueItem[];
}>;

function groupEntriesByBusiness(entries: CatalogueItem[]): RequestGroup[] {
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
