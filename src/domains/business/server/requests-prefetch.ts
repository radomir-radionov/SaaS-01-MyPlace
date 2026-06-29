import {
  dehydrate,
  hydrate,
  QueryClient,
  type DehydratedState,
} from "@tanstack/react-query";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  catalogItemStorageKey,
  parseCatalogItemStorageKey,
  type CatalogItemStorageRef,
} from "@/domains/business/catalog-item-storage-key";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import {
  prefetchFavoriteCatalogItems,
  type FavoritesPrefetchResult,
} from "@/domains/business/server/favorites-prefetch";
import type { ResolvedCatalogBusinessPayload } from "@/domains/business/queries/resolved-catalog-item-query";
import {
  listConversationsForUser,
} from "@/domains/chat/server";
import {
  pickLatestThreadForBusiness,
  sortThreadsByRecency,
  threadActivityTime,
} from "@/domains/chat/queries";
import type { ConversationThread } from "@/domains/chat/schemas";

export type RequestsPrefetchResult = Readonly<
  FavoritesPrefetchResult & {
    conversations: ConversationThread[];
    lcpImageUrl: string | null;
    dehydratedState: DehydratedState;
  }
>;

function groupRefsByBusiness(
  keys: readonly string[],
): Map<number, CatalogItemStorageRef[]> {
  const byBusiness = new Map<number, CatalogItemStorageRef[]>();
  for (const key of keys) {
    const ref = parseCatalogItemStorageKey(key);
    if (!ref) continue;
    const list = byBusiness.get(ref.businessId) ?? [];
    list.push(ref);
    byBusiness.set(ref.businessId, list);
  }
  return byBusiness;
}

function findCatalogueItem(
  payload: ResolvedCatalogBusinessPayload,
  ref: CatalogItemStorageRef,
): CatalogueItem | null {
  if (ref.kind === "service") {
    const item = payload.services.find((service) => service.id === ref.itemId);
    return item ? { kind: "service", item } : null;
  }
  const item = payload.products.find((product) => product.id === ref.itemId);
  return item ? { kind: "product", item } : null;
}

function resolveEntries(
  keys: readonly string[],
  payloadsByBusinessId: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >,
): CatalogueItem[] {
  const entries: CatalogueItem[] = [];
  for (const [businessId, refs] of groupRefsByBusiness(keys)) {
    const payload = payloadsByBusinessId[businessId];
    if (!payload) continue;
    for (const ref of refs) {
      const entry = findCatalogueItem(payload, ref);
      if (entry) entries.push(entry);
    }
  }
  return entries;
}

type RequestGroup = Readonly<{
  businessId: number;
  entries: CatalogueItem[];
  primaryEntry: CatalogueItem;
}>;

function buildRequestGroups(
  entries: readonly CatalogueItem[],
  conversations: readonly ConversationThread[],
): RequestGroup[] {
  const groups = new Map<number, CatalogueItem[]>();
  for (const entry of entries) {
    const businessId = entry.item.businessId;
    const bucket = groups.get(businessId);
    if (bucket) {
      bucket.push(entry);
    } else {
      groups.set(businessId, [entry]);
    }
  }

  return [...groups.entries()]
    .map(([businessId, businessEntries]) => {
      const sortedEntries = [...businessEntries].sort((a, b) =>
        catalogItemStorageKey(a).localeCompare(catalogItemStorageKey(b)),
      );
      return {
        businessId,
        entries: sortedEntries,
        primaryEntry: sortedEntries[0]!,
      };
    })
    .sort((a, b) => {
      const threadA = pickLatestThreadForBusiness(conversations, a.businessId);
      const threadB = pickLatestThreadForBusiness(conversations, b.businessId);
      const timeA = threadA ? threadActivityTime(threadA) : 0;
      const timeB = threadB ? threadActivityTime(threadB) : 0;
      if (timeB !== timeA) return timeB - timeA;
      return catalogItemStorageKey(a.primaryEntry).localeCompare(
        catalogItemStorageKey(b.primaryEntry),
      );
    });
}

function itemImageFromThread(
  thread: ConversationThread,
  payloadsByBusinessId: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >,
): string | null {
  const requestedItem = thread.requestedItem;
  if (!requestedItem) return null;

  const payload = payloadsByBusinessId[thread.businessId];
  if (!payload) return null;

  const ref: CatalogItemStorageRef = {
    kind: requestedItem.kind,
    businessId: thread.businessId,
    itemId: requestedItem.itemId,
  };
  return findCatalogueItem(payload, ref)?.item.image ?? null;
}

function threadThumbnailUrl(
  thread: ConversationThread,
  viewerUserId: string | undefined,
  payloadsByBusinessId: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >,
): string | null {
  const itemImage = itemImageFromThread(thread, payloadsByBusinessId);
  if (itemImage) return itemImage;

  const isOwnerViewer = viewerUserId === thread.ownerUserId;
  if (isOwnerViewer) {
    return thread.peer?.avatarUrl ?? thread.business.logo ?? null;
  }
  return thread.business.logo ?? null;
}

export function resolveRequestsLcpImageUrl(options: Readonly<{
  itemKeys: readonly string[];
  payloadsByBusinessId: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >;
  conversations: readonly ConversationThread[];
  viewerUserId?: string;
}>): string | null {
  const { itemKeys, payloadsByBusinessId, conversations, viewerUserId } =
    options;

  if (itemKeys.length > 0) {
    const groups = buildRequestGroups(
      resolveEntries(itemKeys, payloadsByBusinessId),
      conversations,
    );
    const firstEntry = groups[0]?.primaryEntry;
    return firstEntry?.item.image ?? null;
  }

  const firstThread = sortThreadsByRecency(conversations)[0];
  if (!firstThread) return null;

  return threadThumbnailUrl(firstThread, viewerUserId, payloadsByBusinessId);
}

function requestedItemKeysFromConversations(
  conversations: readonly ConversationThread[],
): string[] {
  const keys: string[] = [];
  for (const thread of conversations) {
    const requestedItem = thread.requestedItem;
    if (!requestedItem) continue;
    keys.push(
      `${requestedItem.kind}:${thread.businessId}:${requestedItem.itemId}`,
    );
  }
  return keys;
}

/** Seeds TanStack Query for /requests (catalog items + conversations + LCP). */
export async function prefetchRequestsPage(options: Readonly<{
  initialItemKeys: readonly string[];
}>): Promise<RequestsPrefetchResult> {
  const sessionUser = await getSessionUser();
  let conversations: ConversationThread[] = [];
  if (sessionUser) {
    try {
      conversations = await listConversationsForUser(sessionUser.id);
    } catch {
      // Client refetches after hydration.
    }
  }

  const catalogItemKeys = [
    ...new Set([
      ...options.initialItemKeys,
      ...requestedItemKeysFromConversations(conversations),
    ]),
  ];
  const catalogPrefetch = await prefetchFavoriteCatalogItems(catalogItemKeys);

  const queryClient = new QueryClient();
  hydrate(queryClient, catalogPrefetch.dehydratedState);
  queryClient.setQueryData(["conversations"], conversations);

  const lcpImageUrl = resolveRequestsLcpImageUrl({
    itemKeys: options.initialItemKeys,
    payloadsByBusinessId: catalogPrefetch.payloadsByBusinessId,
    conversations,
    viewerUserId: sessionUser?.id,
  });

  return {
    ...catalogPrefetch,
    conversations,
    lcpImageUrl,
    dehydratedState: dehydrate(queryClient),
  };
}
