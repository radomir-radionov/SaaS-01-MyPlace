import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  getUserActiveRequestKey,
  listUserFavoriteKeys,
  listUserFollowedSlugs,
  listUserRequestKeys,
} from "@/domains/business/server/consumer-saved";

export type ConsumerSavedPrefetch = Readonly<{
  favoriteKeys: string[];
  requestKeys: string[];
  activeRequestKey: string | null;
  followedSlugs: string[];
}>;

const EMPTY: ConsumerSavedPrefetch = {
  favoriteKeys: [],
  requestKeys: [],
  activeRequestKey: null,
  followedSlugs: [],
};

/** Loads signed-in shopper saved lists for SSR prefetch (falls back to empty for guests). */
export async function getConsumerSavedForPrefetch(): Promise<ConsumerSavedPrefetch> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return EMPTY;

  const [favoriteKeys, requestKeys, activeRequestKey, followedSlugs] =
    await Promise.all([
      listUserFavoriteKeys(sessionUser.id),
      listUserRequestKeys(sessionUser.id),
      getUserActiveRequestKey(sessionUser.id),
      listUserFollowedSlugs(sessionUser.id),
    ]);

  return {
    favoriteKeys,
    requestKeys,
    activeRequestKey,
    followedSlugs,
  };
}
