import { pullBusinessFollowsFromServer } from "@/domains/business/hooks/use-business-follows";
import { pullClientFavoritesFromServer } from "@/domains/business/hooks/use-client-favorites";
import { markAllConsumerSavedStateOwnersForUser } from "@/shared/lib/user-scoped-consumer-storage";

/** Hydrates follows and favorites before shell navigation so sidebar badges are correct. */
export async function prefetchConsumerSavedState(userId: string): Promise<void> {
  await Promise.allSettled([
    pullBusinessFollowsFromServer(),
    pullClientFavoritesFromServer(),
  ]);
  markAllConsumerSavedStateOwnersForUser(userId);
}
