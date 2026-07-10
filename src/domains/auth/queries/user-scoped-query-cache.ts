import type { QueryClient } from "@tanstack/react-query";
import { clearLocalConversationReadAcknowledgements } from "@/domains/chat/queries";

const USER_SCOPED_QUERY_KEYS = [
  ["conversations"],
  ["conversation-messages"],
  ["open-conversation"],
  ["my-businesses"],
] as const;

/** Public catalog caches that can include pages owned by a deleted account. */
const PUBLIC_CATALOG_QUERY_KEYS = [
  ["catalog-pages"],
  ["catalog-search"],
  ["catalog-facets"],
] as const;

/** Clears cached data that belongs to the previously signed-in user. */
export function clearUserScopedQueryCache(queryClient: QueryClient): void {
  clearLocalConversationReadAcknowledgements();
  for (const queryKey of USER_SCOPED_QUERY_KEYS) {
    void queryClient.cancelQueries({ queryKey });
    queryClient.removeQueries({ queryKey });
  }
}

/** Marks home catalog queries stale so deleted owned pages disappear without a hard reload. */
export function invalidatePublicCatalogQueryCache(
  queryClient: QueryClient,
): void {
  for (const queryKey of PUBLIC_CATALOG_QUERY_KEYS) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
