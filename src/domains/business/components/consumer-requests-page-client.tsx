"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useResolvedCatalogItemKeys } from "@/domains/business/hooks/use-resolved-catalog-item-keys";
import {
  catalogItemStorageKey,
  parseCatalogItemStorageKey,
} from "@/domains/business/catalog-item-storage-key";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { ConsumerCatalogItemRow } from "@/domains/business/components/consumer-catalog-item-row";
import {
  requestStatusTone,
  resolveRequestStatusKey,
} from "@/domains/business/components/request-status-badge";
import { useMyBusinesses } from "@/domains/business/queries";
import { ChatApiError } from "@/domains/chat/queries/api-client";
import {
  useConversations,
  useOpenConversationForBusiness,
  type ConversationThread,
} from "@/domains/chat/queries";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import { ConversationMessagePanel } from "@/domains/chat/components/conversation-message-panel";
import { Button } from "@/shared/components/ui/button";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { cn } from "@/shared/lib/utils";

type RequestKindFilter = "all" | "service" | "product";

const requestsWorkspacePanelClassName = cn(
  "flex min-h-0 flex-1 overflow-hidden bg-card",
  "gap-0 flex-col md:flex-row",
);

function pickLatestThreadForBusiness(
  threads: readonly ConversationThread[],
  businessId: number,
): ConversationThread | null {
  const matches = threads.filter((thread) => thread.businessId === businessId);
  if (matches.length === 0) return null;
  return [...matches].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0]!;
}

function RequestsChatPanel({
  businessId,
  requestedItem,
  currentUserId,
  ownsTargetBusiness,
  headerAction,
}: Readonly<{
  businessId: number | null;
  requestedItem: CatalogueItem | null;
  currentUserId: string | undefined;
  ownsTargetBusiness: boolean;
  headerAction?: React.ReactNode;
}>) {
  const t = useTranslations("dashboard.consumer.requests");

  if (businessId == null) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t("selectItem")}
      </div>
    );
  }

  return (
    <RequestsChatPanelInner
      key={businessId}
      businessId={businessId}
      requestedItem={requestedItem}
      currentUserId={currentUserId}
      ownsTargetBusiness={ownsTargetBusiness}
      headerAction={headerAction}
    />
  );
}

function RequestsChatPanelInner({
  businessId,
  requestedItem,
  currentUserId,
  ownsTargetBusiness,
  headerAction,
}: Readonly<{
  businessId: number;
  requestedItem: CatalogueItem | null;
  currentUserId: string | undefined;
  ownsTargetBusiness: boolean;
  headerAction?: React.ReactNode;
}>) {
  const t = useTranslations("dashboard.consumer.requests");
  const tBusiness = useTranslations("business");
  const { data: threads = [], isLoading: threadsLoading } =
    useConversations(!ownsTargetBusiness);

  const existingThread = useMemo(
    () =>
      ownsTargetBusiness ? null : pickLatestThreadForBusiness(threads, businessId),
    [businessId, ownsTargetBusiness, threads],
  );

  const needsCreate = !ownsTargetBusiness && existingThread == null;

  const {
    data: createdThread,
    isLoading: isCreating,
    error: createError,
  } = useOpenConversationForBusiness(businessId, needsCreate);

  const thread = existingThread ?? createdThread ?? null;

  const openError = useMemo(() => {
    if (ownsTargetBusiness) return null;
    if (createError == null) return null;
    if (
      createError instanceof ChatApiError &&
      createError.code === NO_BUSINESS_OWNER_ERROR
    ) {
      return "noOwner" as const;
    }
    return "generic" as const;
  }, [createError, ownsTargetBusiness]);

  const isOpening =
    threadsLoading || (needsCreate && isCreating && thread == null);

  if (ownsTargetBusiness) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t("noClientMessages")}
      </div>
    );
  }

  if (isOpening && openError == null) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 p-8 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden />
        <span>{t("openingChat")}</span>
      </div>
    );
  }

  if (openError != null) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-destructive">
        {openError === "noOwner"
          ? tBusiness("toast.messageNoOwner")
          : tBusiness("toast.messageOpenError")}
      </div>
    );
  }

  return (
    <ConversationMessagePanel
      thread={thread}
      currentUserId={currentUserId}
      requestedItem={requestedItem}
      headerAction={headerAction}
    />
  );
}

export function ConsumerRequestsPageClient() {
  const t = useTranslations("dashboard.consumer.requests");
  const router = useRouter();
  const searchParams = useSearchParams();
  const itemFromUrl = searchParams.get("item");
  const businessFromUrl = searchParams.get("business");
  const businessIdFromUrl = useMemo(() => {
    if (!businessFromUrl) return null;
    const parsed = Number(businessFromUrl);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [businessFromUrl]);
  const access = useConsumerAccess();
  const { data: user } = useCurrentUser();
  const { data: myBusinesses } = useMyBusinesses(access.canAccessMessages);
  const { data: conversationThreads = [] } = useConversations(
    access.canAccessMessages,
  );
  const clientRequests = useClientRequests();
  const {
    itemKeys,
    activeItemKey,
    setActiveRequest,
    clearActiveRequest,
    removeFromRequest,
  } = clientRequests;
  const [kindFilter, setKindFilter] = useState<RequestKindFilter>("all");
  const { entries, isLoading } = useResolvedCatalogItemKeys(
    access.canAddToRequest ? itemKeys : [],
  );

  const filteredEntries = useMemo(() => {
    if (kindFilter === "all") return entries;
    return entries.filter((entry) => entry.kind === kindFilter);
  }, [entries, kindFilter]);

  const entryByKey = useMemo(() => {
    const map = new Map<string, CatalogueItem>();
    for (const entry of entries) {
      map.set(catalogItemStorageKey(entry), entry);
    }
    return map;
  }, [entries]);

  const threadByBusinessId = useMemo(() => {
    const map = new Map<number, ConversationThread>();
    for (const thread of conversationThreads) {
      const existing = map.get(thread.businessId);
      if (
        !existing ||
        new Date(thread.updatedAt).getTime() >
          new Date(existing.updatedAt).getTime()
      ) {
        map.set(thread.businessId, thread);
      }
    }
    return map;
  }, [conversationThreads]);

  const selectedKey = useMemo(() => {
    const isValidKey = (key: string | null | undefined) =>
      key != null &&
      itemKeys.includes(key) &&
      filteredEntries.some((entry) => catalogItemStorageKey(entry) === key);

    if (isValidKey(itemFromUrl)) {
      return itemFromUrl;
    }
    if (isValidKey(activeItemKey)) {
      return activeItemKey;
    }
    const first = filteredEntries[0];
    return first ? catalogItemStorageKey(first) : null;
  }, [activeItemKey, filteredEntries, itemFromUrl, itemKeys]);

  useEffect(() => {
    if (!itemFromUrl || !itemKeys.includes(itemFromUrl)) return;
    if (activeItemKey !== itemFromUrl) {
      setActiveRequest(itemFromUrl);
    }
  }, [activeItemKey, itemFromUrl, itemKeys, setActiveRequest]);

  const activeEntry = selectedKey
    ? (entryByKey.get(selectedKey) ?? null)
    : null;
  const activeBusinessId = useMemo(() => {
    if (selectedKey) {
      return parseCatalogItemStorageKey(selectedKey)?.businessId ?? null;
    }
    return businessIdFromUrl;
  }, [businessIdFromUrl, selectedKey]);

  const ownsTargetBusiness = useMemo(() => {
    if (activeBusinessId == null) return false;
    return (
      myBusinesses?.businesses.some(
        (business) => business.businessId === activeBusinessId,
      ) ?? false
    );
  }, [activeBusinessId, myBusinesses?.businesses]);

  const showMobilePanel = itemFromUrl != null || businessIdFromUrl != null;

  const mobileChatHeaderAction = showMobilePanel ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-9 gap-1.5 rounded-full bg-muted/80 px-4 text-foreground hover:bg-muted md:hidden"
      onClick={() => router.replace("/requests")}
    >
      <ChevronLeft className="size-4 shrink-0" aria-hidden />
      {t("backToList")}
    </Button>
  ) : undefined;

  const handleSelect = useCallback(
    (entry: CatalogueItem) => {
      const key = catalogItemStorageKey(entry);
      setActiveRequest(key);
      router.replace(`/requests?item=${encodeURIComponent(key)}`);
    },
    [router, setActiveRequest],
  );

  const handleRemove = useCallback(
    (entry: CatalogueItem) => {
      const key = catalogItemStorageKey(entry);
      const wasSelected = selectedKey === key;
      removeFromRequest(entry);
      toast.success(t("removed"));

      if (!wasSelected) return;

      const remaining = filteredEntries.filter(
        (item) => catalogItemStorageKey(item) !== key,
      );
      const next = remaining[0];
      if (next) {
        handleSelect(next);
      } else {
        clearActiveRequest();
        router.replace("/requests");
      }
    },
    [
      clearActiveRequest,
      filteredEntries,
      handleSelect,
      removeFromRequest,
      router,
      selectedKey,
      t,
    ],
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

  const pageShellClassName = "flex min-h-0 flex-1 flex-col";

  if (access.isLoading) {
    return (
      <div className={cn(pageShellClassName, "items-center justify-center")}>
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span>{t("loading")}</span>
        </div>
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <div className={cn(pageShellClassName, "justify-center")}>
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
      <div className={cn(pageShellClassName, "justify-center")}>
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </div>
    );
  }

  if (itemKeys.length === 0) {
    return (
      <div className={cn(pageShellClassName, "justify-center")}>
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn(pageShellClassName, "items-center justify-center")}>
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span>{t("loading")}</span>
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className={cn(pageShellClassName, "justify-center")}>
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("staleDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={pageShellClassName}>
      {filteredEntries.length === 0 ? (
        <div className={requestsWorkspacePanelClassName}>
          <aside className="flex w-full flex-col border-border md:w-96 md:shrink-0 md:border-r">
            <RequestsListHeader
              kindFilter={kindFilter}
              onKindFilterChange={setKindFilter}
              t={t}
            />
            <div className="flex flex-1 flex-col justify-center p-6">
              <ConsumerSavedEmptyState
                title={emptyTitle}
                description={emptyDescription}
                action={
                  <Button variant="secondary" asChild>
                    <Link href="/">{t("browseCta")}</Link>
                  </Button>
                }
              />
            </div>
          </aside>
          <section className="hidden min-w-0 flex-1 flex-col md:flex">
            {access.canAccessMessages ? (
              <RequestsChatPanel
                businessId={activeBusinessId}
                requestedItem={activeEntry}
                currentUserId={user?.id}
                ownsTargetBusiness={ownsTargetBusiness}
                headerAction={mobileChatHeaderAction}
              />
            ) : null}
          </section>
        </div>
      ) : (
        <div className={requestsWorkspacePanelClassName}>
          <aside
            className={cn(
              "flex w-full flex-col border-border md:w-96 md:shrink-0 md:border-r",
              showMobilePanel && "hidden md:flex",
            )}
          >
            <RequestsListHeader
              kindFilter={kindFilter}
              onKindFilterChange={setKindFilter}
              t={t}
            />
            <ul className="min-h-0 flex-1 overflow-y-auto p-3">
              <div className="flex flex-col gap-3">
                {filteredEntries.map((entry) => {
                  const key = catalogItemStorageKey(entry);
                  const statusKey = resolveRequestStatusKey(
                    threadByBusinessId.get(entry.item.businessId),
                    user?.id,
                  );
                  return (
                    <li key={key}>
                      <ConsumerCatalogItemRow
                        entry={entry}
                        isSelected={selectedKey === key}
                        onSelect={() => handleSelect(entry)}
                        onRemove={() => handleRemove(entry)}
                        statusLabel={t(`status.${statusKey}`)}
                        statusTone={requestStatusTone(statusKey)}
                      />
                    </li>
                  );
                })}
              </div>
            </ul>
          </aside>

          <section
            className={cn(
              "flex min-h-0 min-w-0 flex-1 flex-col",
              !showMobilePanel && "hidden md:flex",
            )}
          >
            {access.canAccessMessages ? (
              <RequestsChatPanel
                businessId={activeBusinessId}
                requestedItem={activeEntry}
                currentUserId={user?.id}
                ownsTargetBusiness={ownsTargetBusiness}
                headerAction={mobileChatHeaderAction}
              />
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

type RequestsListHeaderProps = Readonly<{
  kindFilter: RequestKindFilter;
  onKindFilterChange: (value: RequestKindFilter) => void;
  t: ReturnType<typeof useTranslations<"dashboard.consumer.requests">>;
}>;

function RequestsListHeader({
  kindFilter,
  onKindFilterChange,
  t,
}: RequestsListHeaderProps) {
  return (
    <div className="space-y-3 px-4 py-3">
      <h2 className="text-sm font-medium text-muted-foreground">
        {t("listLabel")}
      </h2>
      <SegmentedControl
        value={kindFilter}
        onChange={onKindFilterChange}
        options={[
          { value: "all" as const, label: t("tabs.all") },
          { value: "service" as const, label: t("tabs.services") },
          { value: "product" as const, label: t("tabs.products") },
        ]}
        ariaLabel={t("tabsLabel")}
        compact
        stretch
      />
    </div>
  );
}
