import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  listUserFavoriteKeys,
  listUserFollowedSlugs,
} from "@/domains/business/server/consumer-saved";

export type ConsumerSavedShellSnapshot = Readonly<{
  userId: string;
  favoriteKeys: readonly string[];
  followedSlugs: readonly string[];
}>;

/** Server-side follows/favorites for shell sidebar hydration. */
export async function getConsumerSavedShellSnapshot(): Promise<ConsumerSavedShellSnapshot | null> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return null;

  const [favoriteKeys, followedSlugs] = await Promise.all([
    listUserFavoriteKeys(sessionUser.id),
    listUserFollowedSlugs(sessionUser.id),
  ]);

  return {
    userId: sessionUser.id,
    favoriteKeys,
    followedSlugs,
  };
}
