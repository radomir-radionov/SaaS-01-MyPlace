"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChevronLeft, CircleAlert, X } from "lucide-react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";
import { setsEqualStrings } from "@/shared/lib/sync-consumer-saved-set";
import { useSyncedSearchParams } from "@/shared/lib/use-synced-search-params";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useResolvedCatalogItemKeys } from "@/domains/business/hooks/use-resolved-catalog-item-keys";
import {
  catalogItemStorageKey,
  parseCatalogItemStorageKey,
} from "@/domains/business/catalog-item-storage-key";
import {
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { DataLoadError } from "@/shared/components/data-load-error";
import {
  ConsumerCatalogItemRow,
  consumerCatalogItemMoreButtonClassName,
} from "@/domains/business/components/consumer-catalog-item-row";
import { ConsumerConversationRequestRow } from "@/domains/business/components/consumer-conversation-request-row";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import {
  resolveLastMessageDeliveryState,
} from "@/domains/business/components/request-status-badge";
import { useBusinessById, useMyBusinesses } from "@/domains/business/queries";
import {
  CONVERSATIONS_POLL_ACTIVE_MS,
  pickLatestThreadForBusiness,
  prefetchConversationMessages,
  sortThreadsByRecency,
  threadActivityTime,
  useConversations,
  useOpenConversationForBusiness,
  type ConversationThread,
} from "@/domains/chat/queries";
import { useDeleteConversation } from "@/domains/chat/mutations";
import { ConversationMessagePanel } from "@/domains/chat/components/conversation-message-panel";
import { Button } from "@/shared/components/ui/button";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { AppLogo } from "@/shared/components/app-logo";
import { useHomeMobileChromeMenu } from "@/domains/marketing/components/home-mobile-chrome-context";
import { cn } from "@/shared/lib/utils";
import type { ResolvedCatalogBusinessPayload } from "@/domains/business/queries/resolved-catalog-item-query";
import { CATALOG_LCP_FETCH_PRIORITY_INDEX } from "@/domains/business/components/business-catalogue-grid";

type RequestKindFilter = "all" | "service" | "product";
const REQUEST_KIND_FILTERS = ["all", "service", "product"] as const satisfies readonly RequestKindFilter[];
type RequestGroup = {
  businessId: number;
  entries: CatalogueItem[];
  primaryEntry: CatalogueItem;
  primaryKey: string;
};

function parseRequestKindFilter(value: string | null): RequestKindFilter {
  if (value && (REQUEST_KIND_FILTERS as readonly string[]).includes(value)) {
    return value as RequestKindFilter;
  }
  return "all";
}

const requestsWorkspacePanelClassName = cn(
  "flex min-h-0 flex-1 overflow-hidden bg-card",
  "gap-0 flex-col md:flex-row",
);

const MD_VIEWPORT_QUERY = "(min-width: 768px)";

function useHasHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function useMdViewport(): boolean {
  const [isMd, setIsMd] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MD_VIEWPORT_QUERY);
    const update = () => setIsMd(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return isMd;
}

function isChatPanelVisible(showMobilePanel: boolean, isMdViewport: boolean): boolean {
  return showMobilePanel || isMdViewport;
}

type ResponsiveChatPanelSectionProps = Readonly<{
  showMobilePanel: boolean;
  className?: string;
  children: ReactNode;
}>;

/** Mount chat only when visible — avoids marking read while the panel is CSS-hidden on mobile. */
function ResponsiveChatPanelSection({
  showMobilePanel,
  className,
  children,
}: ResponsiveChatPanelSectionProps) {
  if (showMobilePanel) {
    return (
      <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
        {children}
      </section>
    );
  }

  return (
    <section
      className={cn("hidden min-h-0 min-w-0 flex-1 flex-col md:flex", className)}
    >
      {children}
    </section>
  );
}

function threadRequestedItemKey(thread: ConversationThread): string | null {
  if (!thread.requestedItem) return null;
  return `${thread.requestedItem.kind}:${thread.businessId}:${thread.requestedItem.itemId}`;
}

function pickDefaultThreadId(
  threads: readonly ConversationThread[],
): string | null {
  const ordered = sortThreadsByRecency(threads);
  const firstUnread = ordered.find((thread) => thread.hasUnread);
  return firstUnread?.id ?? ordered[0]?.id ?? null;
}

function pickDefaultRequestGroup(
  groups: readonly RequestGroup[],
  threads: readonly ConversationThread[],
): RequestGroup | null {
  const orderedGroups = [...groups].sort((a, b) => {
    const threadA = pickLatestThreadForBusiness(threads, a.businessId);
    const threadB = pickLatestThreadForBusiness(threads, b.businessId);
    const timeA = threadA ? threadActivityTime(threadA) : 0;
    const timeB = threadB ? threadActivityTime(threadB) : 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.primaryKey.localeCompare(b.primaryKey);
  });
  const firstUnreadGroup = orderedGroups.find((group) =>
    threads.some(
      (thread) => thread.businessId === group.businessId && thread.hasUnread,
    ),
  );
  return firstUnreadGroup ?? orderedGroups[0] ?? null;
}

function pickEntryKeyForGroup(
  group: RequestGroup,
  threads: readonly ConversationThread[],
): string {
  const unreadThread = threads.find(
    (thread) => thread.businessId === group.businessId && thread.hasUnread,
  );
  if (unreadThread) {
    const threadKey = threadRequestedItemKey(unreadThread);
    if (
      threadKey &&
      group.entries.some((entry) => catalogItemStorageKey(entry) === threadKey)
    ) {
      return threadKey;
    }
  }
  return group.primaryKey;
}

function RequestsChatPanel({
  businessId,
  requestedItem,
  currentUserId,
  ownsTargetBusiness,
  conversationId,
  headerAction,
}: Readonly<{
  businessId: number | null;
  requestedItem: CatalogueItem | null;
  currentUserId: string | undefined;
  ownsTargetBusiness: boolean;
  conversationId?: string | null;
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
      key={`${businessId}:${conversationId ?? "default"}`}
      businessId={businessId}
      requestedItem={requestedItem}
      currentUserId={currentUserId}
      ownsTargetBusiness={ownsTargetBusiness}
      conversationId={conversationId}
      headerAction={headerAction}
    />
  );
}

function RequestsChatPanelInner({
  businessId,
  requestedItem,
  currentUserId,
  ownsTargetBusiness,
  conversationId,
  headerAction,
}: Readonly<{
  businessId: number;
  requestedItem: CatalogueItem | null;
  currentUserId: string | undefined;
  ownsTargetBusiness: boolean;
  conversationId?: string | null;
  headerAction?: React.ReactNode;
}>) {
  const t = useTranslations("dashboard.consumer.requests");
  const tBusiness = useTranslations("business");
  const { data: threads = [], isLoading: threadsLoading } = useConversations(true);

  const existingThread = useMemo(() => {
    if (conversationId) {
      return threads.find((thread) => thread.id === conversationId) ?? null;
    }
    return pickLatestThreadForBusiness(threads, businessId);
  }, [businessId, conversationId, threads]);

  const needsCreate = !ownsTargetBusiness && existingThread == null;

  const conversationRequestedItem = useMemo(
    () =>
      requestedItem
        ? { kind: requestedItem.kind, itemId: requestedItem.item.id }
        : null,
    [requestedItem],
  );

  const {
    data: openConversationResult,
    isLoading: isCreating,
  } = useOpenConversationForBusiness(
    businessId,
    needsCreate,
    conversationRequestedItem,
  );

  const createdThread = useMemo(
    () =>
      openConversationResult?.status === "opened"
        ? openConversationResult.thread
        : null,
    [openConversationResult],
  );
  const thread = ownsTargetBusiness
    ? existingThread
    : (existingThread ?? createdThread ?? null);

  const openError = useMemo<"noOwner" | "generic" | null>(() => {
    if (ownsTargetBusiness) return null;
    if (openConversationResult?.status === "no-owner") return "noOwner";
    if (openConversationResult == null || openConversationResult.status === "opened") {
      return null;
    }
    return "generic";
  }, [openConversationResult, ownsTargetBusiness]);

  const isOpening =
    threadsLoading || (needsCreate && isCreating && thread == null);

  if (ownsTargetBusiness && thread == null) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t("noClientMessages")}
      </div>
    );
  }

  if (isOpening && openError == null) {
    return <RequestsChatPanelSkeleton />;
  }

  if (openError != null) {
    const openErrorMessage =
      openError === "noOwner"
        ? tBusiness("toast.messageNoOwner")
        : tBusiness("toast.messageOpenError");

    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-center shadow-sm">
          <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <CircleAlert className="size-5" aria-hidden />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {t("chatUnavailableTitle")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{openErrorMessage}</p>
          <p className="mt-3 text-xs text-muted-foreground">
            {t("chatUnavailableHint")}
          </p>
        </div>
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

function RequestsInboxView({
  threads,
  entryByThreadId,
  conversationFromUrl,
  currentUserId,
  onSelectConversation,
  onOpenItemDetail,
  showMobilePanel,
  isMdViewport,
  mobileHeaderAction,
  kindFilter,
  onKindFilterChange,
  t,
}: Readonly<{
  threads: ConversationThread[];
  entryByThreadId: ReadonlyMap<string, CatalogueItem>;
  conversationFromUrl: string | null;
  currentUserId: string | undefined;
  onSelectConversation: (conversationId: string) => void;
  onOpenItemDetail: (entry: CatalogueItem) => void;
  showMobilePanel: boolean;
  isMdViewport: boolean;
  mobileHeaderAction?: React.ReactNode;
  kindFilter: RequestKindFilter;
  onKindFilterChange: (value: RequestKindFilter) => void;
  t: ReturnType<typeof useTranslations<"dashboard.consumer.requests">>;
}>) {
  const tMessages = useTranslations("dashboard.consumer.messages");
  const didAutoSelectRef = useRef(false);
  const chatPanelVisible = isChatPanelVisible(showMobilePanel, isMdViewport);

  const filteredThreads = useMemo(() => {
    const base =
      kindFilter === "all"
        ? threads
        : threads.filter((thread) => {
            const entry = entryByThreadId.get(thread.id);
            if (!entry) return true;
            return entry.kind === kindFilter;
          });
    return sortThreadsByRecency(base);
  }, [entryByThreadId, kindFilter, threads]);

  const selectedId = useMemo(() => {
    if (
      conversationFromUrl &&
      filteredThreads.some((thread) => thread.id === conversationFromUrl)
    ) {
      return conversationFromUrl;
    }
    return pickDefaultThreadId(filteredThreads);
  }, [conversationFromUrl, filteredThreads]);

  useEffect(() => {
    if (didAutoSelectRef.current) return;
    if (conversationFromUrl) return;
    if (!isMdViewport) return;
    const targetId = pickDefaultThreadId(filteredThreads);
    if (!targetId) return;
    didAutoSelectRef.current = true;
    onSelectConversation(targetId);
  }, [
    conversationFromUrl,
    filteredThreads,
    isMdViewport,
    onSelectConversation,
  ]);

  const selectedThread = useMemo(
    () => filteredThreads.find((thread) => thread.id === selectedId) ?? null,
    [filteredThreads, selectedId],
  );

  const selectedEntry = selectedId
    ? (entryByThreadId.get(selectedId) ?? null)
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={requestsWorkspacePanelClassName}>
        <aside
          className={cn(
            "flex w-full flex-col border-border md:w-[min(24rem,42vw)] md:shrink-0 md:border-r lg:w-96",
            showMobilePanel && "hidden md:flex",
          )}
        >
          <RequestsListHeader
            kindFilter={kindFilter}
            onKindFilterChange={onKindFilterChange}
            t={t}
            showKindFilter={entryByThreadId.size > 0}
          />
          <ul className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="flex flex-col gap-3">
              {filteredThreads.map((thread, index) => {
                const entry = entryByThreadId.get(thread.id) ?? null;
                const deliveryState = resolveLastMessageDeliveryState(
                  thread,
                  currentUserId,
                );
                const hasNewMessage = thread.hasUnread;
                const isChatOpen =
                  thread.id === selectedId && chatPanelVisible;
                const isLcpRow = index === CATALOG_LCP_FETCH_PRIORITY_INDEX;
                const deliveryLabels = {
                  deliverySentLabel: tMessages("messageSent"),
                  deliveryReadLabel: tMessages("messageRead"),
                  showUnreadBadge: hasNewMessage && !isChatOpen,
                  unreadBadgeLabel: t("newMessage"),
                };
                return (
                  <li key={thread.id}>
                    <div className="group/request-card relative">
                      {entry ? (
                        <ConsumerCatalogItemRow
                          entry={entry}
                          isSelected={thread.id === selectedId}
                          onSelect={() => onSelectConversation(thread.id)}
                          deliveryState={deliveryState}
                          priority={isLcpRow}
                          fetchPriority={isLcpRow ? "high" : undefined}
                          {...deliveryLabels}
                          footerAction={
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className={consumerCatalogItemMoreButtonClassName}
                              onClick={() => onOpenItemDetail(entry)}
                            >
                              {t("viewRequestedItem")}
                            </Button>
                          }
                        />
                      ) : (
                        <ConsumerConversationRequestRow
                          thread={thread}
                          isOwnerViewer={currentUserId === thread.ownerUserId}
                          isSelected={thread.id === selectedId}
                          onSelect={() => onSelectConversation(thread.id)}
                          deliveryState={deliveryState}
                          priority={isLcpRow}
                          fetchPriority={isLcpRow ? "high" : undefined}
                          {...deliveryLabels}
                          photoLabel={tMessages("lastMessagePhoto")}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </div>
          </ul>
        </aside>

        <ResponsiveChatPanelSection showMobilePanel={showMobilePanel}>
          <ConversationMessagePanel
            thread={selectedThread}
            currentUserId={currentUserId}
            requestedItem={selectedEntry}
            headerAction={mobileHeaderAction}
          />
        </ResponsiveChatPanelSection>
      </div>
    </div>
  );
}

export function ConsumerRequestsPageClient({
  initialItemKeys = [],
  initialPayloadsByBusinessId,
  initialConversations,
}: Readonly<{
  initialItemKeys?: readonly string[];
  initialPayloadsByBusinessId?: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >;
  initialConversations?: readonly ConversationThread[];
}> = {}) {
  const t = useTranslations("dashboard.consumer.requests");
  const tMessages = useTranslations("dashboard.consumer.messages");
  const tLayout = useTranslations("dashboard.layout");
  const tBusiness = useTranslations("business");
  const tRetry = useTranslations("errorPage");
  const router = useRouter();
  const searchParams = useSyncedSearchParams();
  const hasHydrated = useHasHydrated();
  const itemFromUrl = searchParams.get("item");
  const businessFromUrl = searchParams.get("business");
  const conversationFromUrl = searchParams.get("conversation");
  const businessIdFromUrl = useMemo(() => {
    if (!businessFromUrl) return null;
    const parsed = Number(businessFromUrl);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [businessFromUrl]);
  const access = useConsumerAccess();
  const queryClient = useQueryClient();
  const isMdViewport = useMdViewport();
  const didAutoSelectRef = useRef(false);
  const { data: user } = useCurrentUser();
  const { data: myBusinesses } = useMyBusinesses(access.canAccessMessages);
  const { data: conversationThreads = [], isLoading: conversationsLoading, isError: conversationsError, refetch: refetchConversations } = useConversations(
    access.canAccessMessages,
    { refetchInterval: access.canAccessMessages ? CONVERSATIONS_POLL_ACTIVE_MS : false },
  );
  const conversationThreadsResolved = useMemo(
    () =>
      conversationThreads.length > 0
        ? conversationThreads
        : [...(initialConversations ?? [])],
    [conversationThreads, initialConversations],
  );
  const conversationsPending =
    conversationsLoading &&
    conversationThreads.length === 0 &&
    (initialConversations?.length ?? 0) === 0;
  const hasPrefetchedCatalog =
    initialItemKeys.length > 0 &&
    Object.keys(initialPayloadsByBusinessId ?? {}).length > 0;
  const sortedConversationThreads = useMemo(
    () => sortThreadsByRecency(conversationThreadsResolved),
    [conversationThreadsResolved],
  );
  const deleteConversation = useDeleteConversation();
  const clientRequests = useClientRequests();
  const {
    itemKeys: clientItemKeys,
    activeItemKey,
    setActiveRequest,
    clearActiveRequest,
    removeFromRequest,
    removeRequestKeys,
  } = clientRequests;
  // After hydration, localStorage/client store is authoritative — including empty
  // (do not fall back to SSR keys or removed items reappear).
  const itemKeys = useMemo(
    () => (hasHydrated ? clientItemKeys : [...initialItemKeys]),
    [clientItemKeys, hasHydrated, initialItemKeys],
  );

  useEffect(() => {
    if (!hasHydrated) return;
    if (!setsEqualStrings(clientItemKeys, initialItemKeys)) {
      router.refresh();
    }
  }, [clientItemKeys, hasHydrated, initialItemKeys, router]);
  const [kindFilter, setKindFilter] = useState<RequestKindFilter>(() =>
    parseRequestKindFilter(searchParams.get("kind")),
  );
  const [detailEntry, setDetailEntry] = useState<CatalogueItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const { entries, missingKeys, isLoading, isError, refetch } = useResolvedCatalogItemKeys(
    access.canAddToRequest ? itemKeys : [],
    initialPayloadsByBusinessId,
  );
  const ownerInboxItemKeys = useMemo(() => {
    if (itemKeys.length > 0 || user == null) return [];
    return conversationThreadsResolved
      .map(threadRequestedItemKey)
      .filter((key): key is string => key != null);
  }, [conversationThreadsResolved, itemKeys.length, user]);
  const {
    entries: inboxResolvedEntries,
    isLoading: inboxEntriesLoading,
  } = useResolvedCatalogItemKeys(
    access.canAddToRequest && itemKeys.length === 0 ? ownerInboxItemKeys : [],
    initialPayloadsByBusinessId,
  );
  const inboxEntryByThreadId = useMemo(() => {
    const map = new Map<string, CatalogueItem>();
    for (const thread of conversationThreadsResolved) {
      const key = threadRequestedItemKey(thread);
      if (!key) continue;
      const entry = inboxResolvedEntries.find(
        (candidate) => catalogItemStorageKey(candidate) === key,
      );
      if (entry) map.set(thread.id, entry);
    }
    return map;
  }, [conversationThreadsResolved, inboxResolvedEntries]);
  const { data: detailBusiness } = useBusinessById(detailEntry?.item.businessId);

  useEffect(() => {
    if (isLoading || isError || missingKeys.length === 0) return;
    removeRequestKeys(missingKeys);
  }, [isError, isLoading, missingKeys, removeRequestKeys]);

  const filteredEntries = useMemo(() => {
    if (kindFilter === "all") return entries;
    return entries.filter((entry) => entry.kind === kindFilter);
  }, [entries, kindFilter]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<number, CatalogueItem[]>();
    for (const entry of filteredEntries) {
      const businessId = entry.item.businessId;
      const bucket = groups.get(businessId);
      if (bucket) {
        bucket.push(entry);
      } else {
        groups.set(businessId, [entry]);
      }
    }

    return [...groups.entries()]
      .map<RequestGroup>(([businessId, businessEntries]) => {
        const sortedEntries = [...businessEntries].sort((a, b) =>
          catalogItemStorageKey(a).localeCompare(catalogItemStorageKey(b)),
        );
        const primaryEntry = sortedEntries[0]!;
        return {
          businessId,
          entries: sortedEntries,
          primaryEntry,
          primaryKey: catalogItemStorageKey(primaryEntry),
        };
      })
      .sort((a, b) => {
        const threadA = pickLatestThreadForBusiness(
          sortedConversationThreads,
          a.businessId,
        );
        const threadB = pickLatestThreadForBusiness(
          sortedConversationThreads,
          b.businessId,
        );
        const timeA = threadA ? threadActivityTime(threadA) : 0;
        const timeB = threadB ? threadActivityTime(threadB) : 0;
        if (timeB !== timeA) return timeB - timeA;
        return a.primaryKey.localeCompare(b.primaryKey);
      });
  }, [filteredEntries, sortedConversationThreads]);

  const entryByKey = useMemo(() => {
    const map = new Map<string, CatalogueItem>();
    for (const entry of entries) {
      map.set(catalogItemStorageKey(entry), entry);
    }
    return map;
  }, [entries]);

  const threadByBusinessId = useMemo(() => {
    const map = new Map<number, ConversationThread>();
    for (const thread of conversationThreadsResolved) {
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
  }, [conversationThreadsResolved]);

  const selectedKey = useMemo(() => {
    const isValidKey = (key: string | null | undefined) =>
      key != null &&
      itemKeys.includes(key) &&
      filteredEntries.some((entry) => catalogItemStorageKey(entry) === key);

    const hasExplicitNav =
      itemFromUrl != null ||
      businessIdFromUrl != null ||
      conversationFromUrl != null;

    if (isValidKey(itemFromUrl)) {
      return itemFromUrl;
    }
    if (hasExplicitNav && isValidKey(activeItemKey)) {
      return activeItemKey;
    }
    if (
      isValidKey(activeItemKey) &&
      !conversationThreadsResolved.some((thread) => thread.hasUnread)
    ) {
      return activeItemKey;
    }

    const defaultGroup = pickDefaultRequestGroup(
      groupedEntries,
      conversationThreadsResolved,
    );
    if (!defaultGroup) {
      const first = filteredEntries[0];
      return first ? catalogItemStorageKey(first) : null;
    }
    return pickEntryKeyForGroup(defaultGroup, conversationThreadsResolved);
  }, [
    activeItemKey,
    businessIdFromUrl,
    conversationFromUrl,
    conversationThreadsResolved,
    filteredEntries,
    groupedEntries,
    itemFromUrl,
    itemKeys,
  ]);

  const selectedBusinessId = useMemo(() => {
    const availableBusinessIds = new Set(
      groupedEntries.map((group) => group.businessId),
    );

    if (selectedKey) {
      const selectedBusiness = parseCatalogItemStorageKey(selectedKey)?.businessId;
      if (selectedBusiness != null && availableBusinessIds.has(selectedBusiness)) {
        return selectedBusiness;
      }
    }

    if (businessIdFromUrl != null && availableBusinessIds.has(businessIdFromUrl)) {
      return businessIdFromUrl;
    }

    const defaultGroup = pickDefaultRequestGroup(
      groupedEntries,
      conversationThreadsResolved,
    );
    return defaultGroup?.businessId ?? null;
  }, [
    businessIdFromUrl,
    groupedEntries,
    conversationThreadsResolved,
    selectedKey,
  ]);

  const activeGroup = useMemo(
    () =>
      selectedBusinessId == null
        ? null
        : groupedEntries.find((group) => group.businessId === selectedBusinessId) ??
          null,
    [groupedEntries, selectedBusinessId],
  );

  const activeEntry = useMemo(() => {
    if (!activeGroup) return null;

    if (selectedKey) {
      const selected = activeGroup.entries.find(
        (entry) => catalogItemStorageKey(entry) === selectedKey,
      );
      if (selected) return selected;
    }

    return activeGroup.primaryEntry;
  }, [activeGroup, selectedKey]);

  const activeBusinessId = selectedBusinessId;

  const ownsTargetBusiness = useMemo(() => {
    if (activeBusinessId == null) return false;
    return (
      myBusinesses?.businesses.some(
        (business) => business.businessId === activeBusinessId,
      ) ?? false
    );
  }, [activeBusinessId, myBusinesses?.businesses]);

  const showMobilePanel =
    itemFromUrl != null || businessIdFromUrl != null || conversationFromUrl != null;
  const chatPanelVisible = isChatPanelVisible(showMobilePanel, isMdViewport);

  useEffect(() => {
    const nextParams = new URLSearchParams(searchParams.toString());
    if (kindFilter !== "all") {
      nextParams.set("kind", kindFilter);
    } else {
      nextParams.delete("kind");
    }

    const currentQuery = searchParams.toString();
    const nextQuery = nextParams.toString();
    if (currentQuery === nextQuery) return;

    replaceBrowserUrl(nextQuery);
  }, [kindFilter, searchParams]);

  const buildRequestsQuery = useCallback(
    (patch: {
      business?: number | null;
      item?: string | null;
      conversation?: string | null;
      clearConversation?: boolean;
    }): string => {
      const params = new URLSearchParams(searchParams.toString());

      if (patch.business !== undefined) {
        if (patch.business == null) {
          params.delete("business");
        } else {
          params.set("business", String(patch.business));
        }
      }

      if (patch.item !== undefined) {
        if (!patch.item) {
          params.delete("item");
        } else {
          params.set("item", patch.item);
        }
      }

      if (patch.conversation !== undefined) {
        if (!patch.conversation) {
          params.delete("conversation");
        } else {
          params.set("conversation", patch.conversation);
        }
      }

      if (patch.clearConversation) {
        params.delete("conversation");
      }

      if (kindFilter !== "all") {
        params.set("kind", kindFilter);
      } else {
        params.delete("kind");
      }

      return params.toString();
    },
    [kindFilter, searchParams],
  );

  const syncRequestsUrl = useCallback(
    (patch: Parameters<typeof buildRequestsQuery>[0]) => {
      replaceBrowserUrl(buildRequestsQuery(patch));
    },
    [buildRequestsQuery],
  );

  useEffect(() => {
    if (didAutoSelectRef.current) return;
    if (itemFromUrl || businessIdFromUrl || conversationFromUrl) return;
    if (groupedEntries.length === 0) return;

    const defaultGroup = pickDefaultRequestGroup(
      groupedEntries,
      conversationThreadsResolved,
    );
    if (!defaultGroup) return;

    didAutoSelectRef.current = true;
    setActiveRequest(pickEntryKeyForGroup(defaultGroup, conversationThreadsResolved));
    if (isMdViewport) {
      syncRequestsUrl({ business: defaultGroup.businessId, item: null });
    }
  }, [
    businessIdFromUrl,
    conversationFromUrl,
    conversationThreadsResolved,
    groupedEntries,
    isMdViewport,
    itemFromUrl,
    setActiveRequest,
    syncRequestsUrl,
  ]);

  const handleSelectConversation = useCallback(
    (conversationId: string) => {
      prefetchConversationMessages(queryClient, conversationId);
      syncRequestsUrl({
        conversation: conversationId,
        business: null,
        item: null,
      });
    },
    [queryClient, syncRequestsUrl],
  );

  const formatCategory = useCallback(
    (category: string) =>
      category === UNCATEGORIZED ? tBusiness("otherCategory") : category,
    [tBusiness],
  );

  const mobileChatHeaderAction = showMobilePanel ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-9 shrink-0 md:hidden"
      onClick={() => {
        if (conversationFromUrl) {
          syncRequestsUrl({
            conversation: null,
            business: null,
            item: null,
          });
          return;
        }
        syncRequestsUrl({ business: null, item: null, clearConversation: true });
      }}
      aria-label={tLayout("back")}
    >
      <ChevronLeft className="size-5 shrink-0" aria-hidden />
    </Button>
  ) : undefined;

  const handleSelectBusiness = useCallback(
    (group: RequestGroup) => {
      const thread = threadByBusinessId.get(group.businessId);
      if (thread) {
        prefetchConversationMessages(queryClient, thread.id);
      }
      setActiveRequest(group.primaryKey);
      syncRequestsUrl({ business: group.businessId, item: null, clearConversation: true });
    },
    [queryClient, setActiveRequest, syncRequestsUrl, threadByBusinessId],
  );

  const handleSelectItem = useCallback(
    (entry: CatalogueItem) => {
      const key = catalogItemStorageKey(entry);
      setActiveRequest(key);
      const businessId = parseCatalogItemStorageKey(key)?.businessId;
      if (businessId != null) {
        syncRequestsUrl({ business: businessId, item: null, clearConversation: true });
      } else {
        syncRequestsUrl({ item: key, business: null, clearConversation: true });
      }
    },
    [setActiveRequest, syncRequestsUrl],
  );

  const handleOpenItemDetail = useCallback(
    (entry: CatalogueItem) => {
      setDetailEntry(entry);
      setDetailOpen(true);
    },
    [],
  );

  const handleDetailOpenChange = useCallback((open: boolean) => {
    setDetailOpen(open);
    if (!open) {
      setDetailEntry(null);
    }
  }, []);

  const handleDetailRequestAction = useCallback((_entry: CatalogueItem) => {
    // Requests page detail is informative; item is already in request list.
  }, []);

  const handleRemoveItem = useCallback(
    (group: RequestGroup, entry: CatalogueItem) => {
      const removedKey = catalogItemStorageKey(entry);
      const isSelectedBusiness = selectedBusinessId === group.businessId;
      const isSelectedItem = selectedKey === removedKey;

      removeFromRequest(entry);
      toast.success(t("removed"));

      const remainingInGroup = group.entries.filter(
        (groupEntry) => catalogItemStorageKey(groupEntry) !== removedKey,
      );
      if (remainingInGroup.length > 0) {
        if (isSelectedBusiness && isSelectedItem) {
          const nextEntry = remainingInGroup[0]!;
          setActiveRequest(catalogItemStorageKey(nextEntry));
          syncRequestsUrl({ business: group.businessId, item: null, clearConversation: true });
        }
        return;
      }

      const threadToDelete = threadByBusinessId.get(group.businessId);
      if (threadToDelete) {
        deleteConversation.mutate(threadToDelete.id);
      }

      const remainingGroups = groupedEntries.filter(
        (existingGroup) => existingGroup.businessId !== group.businessId,
      );

      if (remainingGroups.length === 0) {
        clearActiveRequest();
        syncRequestsUrl({ business: null, item: null, clearConversation: true });
        return;
      }

      if (isSelectedBusiness) {
        const nextGroup = remainingGroups[0]!;
        setActiveRequest(nextGroup.primaryKey);
        syncRequestsUrl({
          business: nextGroup.businessId,
          item: null,
          clearConversation: true,
        });
      }
    },
    [
      clearActiveRequest,
      groupedEntries,
      removeFromRequest,
      selectedBusinessId,
      selectedKey,
      setActiveRequest,
      syncRequestsUrl,
      t,
      threadByBusinessId,
      deleteConversation,
    ],
  );

  useEffect(() => {
    if (!activeGroup) return;
    if (itemFromUrl && itemKeys.includes(itemFromUrl)) return;

    const activeKeyBelongsToGroup =
      activeItemKey != null &&
      activeGroup.entries.some((entry) => catalogItemStorageKey(entry) === activeItemKey);

    if (!activeKeyBelongsToGroup) {
      setActiveRequest(activeGroup.primaryKey);
    }
  }, [activeGroup, activeItemKey, itemFromUrl, itemKeys, setActiveRequest]);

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
      <RequestsWorkspaceSkeleton
        header={
          <RequestsListHeader
            kindFilter={kindFilter}
            onKindFilterChange={setKindFilter}
            t={t}
          />
        }
      />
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
    if (conversationsPending) {
      return <RequestsWorkspaceSkeleton />;
    }

    if (conversationsError) {
      return (
        <div className={cn(pageShellClassName, "items-center justify-center px-4")}>
          <DataLoadError
            title={tMessages("loadError")}
            retryLabel={tRetry("tryAgain")}
            onRetry={() => void refetchConversations()}
            className="w-full max-w-md"
          />
        </div>
      );
    }

    if (conversationThreadsResolved.length > 0) {
      if (
        ownerInboxItemKeys.length > 0 &&
        inboxEntriesLoading &&
        !hasPrefetchedCatalog
      ) {
        return <RequestsWorkspaceSkeleton />;
      }

      return (
        <>
          <RequestsInboxView
            threads={sortedConversationThreads}
            entryByThreadId={inboxEntryByThreadId}
            conversationFromUrl={conversationFromUrl}
            currentUserId={user?.id}
            onSelectConversation={handleSelectConversation}
            onOpenItemDetail={handleOpenItemDetail}
            showMobilePanel={showMobilePanel}
            isMdViewport={isMdViewport}
            mobileHeaderAction={mobileChatHeaderAction}
            kindFilter={kindFilter}
            onKindFilterChange={setKindFilter}
            t={t}
          />
          <BusinessCatalogueItemDetailDialog
            businessId={detailEntry?.item.businessId ?? 0}
            slug={detailBusiness?.slug ?? ""}
            businessName={detailBusiness?.name}
            entry={detailEntry}
            open={detailOpen}
            onOpenChange={handleDetailOpenChange}
            formatCategory={formatCategory}
            onAddToRequest={handleDetailRequestAction}
            isInRequest={Boolean(detailEntry)}
          />
        </>
      );
    }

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

  if (isError && itemKeys.length > 0) {
    return (
      <div className={cn(pageShellClassName, "items-center justify-center px-4")}>
        <DataLoadError
          title={t("resolveItemsError")}
          retryLabel={tRetry("tryAgain")}
          onRetry={refetch}
          className="w-full max-w-md"
        />
      </div>
    );
  }

  if (isLoading && !hasPrefetchedCatalog) {
    return (
      <RequestsWorkspaceSkeleton
        header={
          <RequestsListHeader
            kindFilter={kindFilter}
            onKindFilterChange={setKindFilter}
            t={t}
          />
        }
      />
    );
  }

  if (
    itemKeys.length > 0 &&
    entries.length === 0 &&
    missingKeys.length > 0 &&
    !isLoading
  ) {
    return (
      <RequestsWorkspaceSkeleton
        header={
          <RequestsListHeader
            kindFilter={kindFilter}
            onKindFilterChange={setKindFilter}
            t={t}
          />
        }
      />
    );
  }

  if (entries.length === 0 && itemKeys.length > 0 && missingKeys.length === 0) {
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
          <aside className="flex w-full flex-col border-border md:w-[min(24rem,42vw)] md:shrink-0 md:border-r lg:w-96">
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
          <ResponsiveChatPanelSection showMobilePanel={showMobilePanel}>
            {access.canAccessMessages ? (
              <RequestsChatPanel
                businessId={activeBusinessId}
                requestedItem={activeEntry}
                currentUserId={user?.id}
                ownsTargetBusiness={ownsTargetBusiness}
                conversationId={conversationFromUrl}
                headerAction={mobileChatHeaderAction}
              />
            ) : null}
          </ResponsiveChatPanelSection>
        </div>
      ) : (
        <div className={requestsWorkspacePanelClassName}>
          <aside
            className={cn(
              "flex w-full flex-col border-border md:w-[min(24rem,42vw)] md:shrink-0 md:border-r lg:w-96",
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
                {groupedEntries.map((group, index) => {
                  const previewEntry =
                    selectedBusinessId === group.businessId && selectedKey
                      ? group.entries.find(
                          (entry) => catalogItemStorageKey(entry) === selectedKey,
                        ) ?? group.primaryEntry
                      : group.primaryEntry;
                  const thread = threadByBusinessId.get(group.businessId);
                  const deliveryState = resolveLastMessageDeliveryState(
                    thread,
                    user?.id,
                  );
                  const hasNewMessage = thread?.hasUnread ?? false;
                  const isChatOpen =
                    selectedBusinessId === group.businessId && chatPanelVisible;
                  const isLcpRow = index === CATALOG_LCP_FETCH_PRIORITY_INDEX;
                  const deliveryLabels = {
                    deliverySentLabel: tMessages("messageSent"),
                    deliveryReadLabel: tMessages("messageRead"),
                    showUnreadBadge: hasNewMessage && !isChatOpen,
                    unreadBadgeLabel: t("newMessage"),
                  };
                  return (
                    <li key={group.businessId}>
                      <div className="group/request-card relative">
                        {group.entries.length > 1 ? (
                          <span className="pointer-events-none absolute right-3 top-2 z-20 inline-flex size-7 items-center justify-center rounded-full bg-muted text-xs font-semibold leading-none text-muted-foreground transition-opacity group-hover/request-card:opacity-0">
                            {group.entries.length}
                          </span>
                        ) : null}
                        <ConsumerCatalogItemRow
                          entry={previewEntry}
                          isSelected={selectedBusinessId === group.businessId}
                          onSelect={() => handleSelectBusiness(group)}
                          onRemove={() => handleRemoveItem(group, previewEntry)}
                          deliveryState={deliveryState}
                          priority={isLcpRow}
                          fetchPriority={isLcpRow ? "high" : undefined}
                          {...deliveryLabels}
                          footerAction={
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className={consumerCatalogItemMoreButtonClassName}
                              onClick={() => handleOpenItemDetail(previewEntry)}
                            >
                              {t("viewRequestedItem")}
                            </Button>
                          }
                        />
                      </div>
                      {selectedBusinessId === group.businessId &&
                      group.entries.length > 1 ? (
                        <ul className="mt-2 space-y-1 px-2">
                          {group.entries.map((entry) => {
                            const key = catalogItemStorageKey(entry);
                            return (
                              <li key={key}>
                                <div className="group/request-subitem flex items-center gap-1">
                                  <button
                                    type="button"
                                    className={cn(
                                      "group flex-1 truncate rounded-md px-2 py-1 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/50",
                                      selectedKey === key &&
                                        "bg-muted/60 font-medium text-foreground",
                                    )}
                                    onClick={() => handleSelectItem(entry)}
                                  >
                                    <span className="catalog-gradient-text-hover">
                                      {entry.item.name}
                                    </span>
                                  </button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 shrink-0 rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted/50 hover:text-destructive focus-visible:opacity-100 group-hover/request-subitem:opacity-100 group-focus-within/request-subitem:opacity-100"
                                    onClick={() => handleRemoveItem(group, entry)}
                                    aria-label={t("removeItem")}
                                  >
                                    <X className="size-4" aria-hidden />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 shrink-0 rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted/50 hover:text-foreground focus-visible:opacity-100 group-hover/request-subitem:opacity-100 group-focus-within/request-subitem:opacity-100"
                                    onClick={() => handleOpenItemDetail(entry)}
                                    aria-label={t("viewRequestedItem")}
                                  >
                                    <ChevronLeft className="size-4 rotate-180" aria-hidden />
                                  </Button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </div>
            </ul>
          </aside>

          <ResponsiveChatPanelSection showMobilePanel={showMobilePanel}>
            {access.canAccessMessages ? (
              <RequestsChatPanel
                businessId={activeBusinessId}
                requestedItem={activeEntry}
                currentUserId={user?.id}
                ownsTargetBusiness={ownsTargetBusiness}
                conversationId={conversationFromUrl}
                headerAction={mobileChatHeaderAction}
              />
            ) : null}
          </ResponsiveChatPanelSection>
        </div>
      )}

      <BusinessCatalogueItemDetailDialog
        businessId={detailEntry?.item.businessId ?? 0}
        slug={detailBusiness?.slug ?? ""}
        businessName={detailBusiness?.name}
        entry={detailEntry}
        open={detailOpen}
        onOpenChange={handleDetailOpenChange}
        formatCategory={formatCategory}
        onAddToRequest={handleDetailRequestAction}
        isInRequest={Boolean(detailEntry)}
      />
    </div>
  );
}

type RequestsListHeaderProps = Readonly<{
  kindFilter: RequestKindFilter;
  onKindFilterChange: (value: RequestKindFilter) => void;
  t: ReturnType<typeof useTranslations<"dashboard.consumer.requests">>;
  showKindFilter?: boolean;
}>;

function RequestsWorkspaceSkeleton({
  header,
}: Readonly<{
  header?: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={requestsWorkspacePanelClassName}>
        <aside className="flex w-full flex-col border-border md:w-96 md:shrink-0 md:border-r">
          {header ?? (
            <div className="space-y-3 px-4 py-3" aria-hidden>
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          )}
          <ul className="min-h-0 flex-1 overflow-y-auto p-3" aria-hidden>
            <div className="flex flex-col gap-3">
              {Array.from({ length: 6 }, (_, index) => (
                <li key={index}>
                  <RequestsListRowSkeleton />
                </li>
              ))}
            </div>
          </ul>
        </aside>
        <section className="hidden min-w-0 flex-1 flex-col md:flex">
          <RequestsChatPanelSkeleton />
        </section>
      </div>
    </div>
  );
}

function RequestsListRowSkeleton() {
  return (
    <div
      className="relative flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm"
      aria-hidden
    >
      <Skeleton className="h-20 w-20 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="absolute right-3 top-3 h-7 w-7 rounded-lg" />
    </div>
  );
}

function RequestsChatPanelSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col p-6" aria-hidden>
      <div className="flex items-center gap-3 border-b border-border/60 pb-4">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 py-5">
        <Skeleton className="h-16 w-2/3 rounded-2xl" />
        <Skeleton className="ml-auto h-14 w-1/2 rounded-2xl" />
        <Skeleton className="h-20 w-3/4 rounded-2xl" />
      </div>
      <div className="border-t border-border/60 pt-4">
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

function RequestsListHeader({
  kindFilter,
  onKindFilterChange,
  t,
  showKindFilter = true,
}: RequestsListHeaderProps) {
  const menuSlot = useHomeMobileChromeMenu();
  const kindOptions = [
    { value: "all" as const, label: t("tabs.all") },
    { value: "service" as const, label: t("tabs.services") },
    { value: "product" as const, label: t("tabs.products") },
  ];

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card px-2 py-2 md:hidden">
        <AppLogo
          showLabel={false}
          className="shrink-0"
          iconWrapperClassName="flex size-9 items-center justify-center"
        />
        {showKindFilter ? (
          <SegmentedControl
            value={kindFilter}
            onChange={onKindFilterChange}
            options={kindOptions}
            ariaLabel={t("tabsLabel")}
            compact
            stretch
            size="sm"
            className="min-w-0 flex-1"
          />
        ) : (
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
            {t("listLabel")}
          </p>
        )}
        {menuSlot ? <div className="shrink-0">{menuSlot}</div> : null}
      </div>

      <div className="hidden space-y-3 px-4 py-3 md:block">
        <h2 className="text-sm font-medium text-muted-foreground">
          {t("listLabel")}
        </h2>
        {showKindFilter ? (
          <SegmentedControl
            value={kindFilter}
            onChange={onKindFilterChange}
            options={kindOptions}
            ariaLabel={t("tabsLabel")}
            compact
            stretch
            className="w-full"
            controlClassName="sm:w-full"
          />
        ) : null}
      </div>
    </>
  );
}
