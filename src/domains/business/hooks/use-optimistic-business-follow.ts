"use client";

import {
  useCallback,
  useEffect,
  useOptimistic,
  useRef,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSyncBusinessFollow } from "@/domains/business/mutations";
import { ApiError } from "@/domains/business/queries/api-client";
import { useBusinessFollowersCount } from "@/domains/business/queries";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";

type FollowOptimisticState = {
  isFollowing: boolean;
  followersCount: number;
};

type FollowOptimisticAction = {
  follow: boolean;
};

function applyFollowOptimistic(
  state: FollowOptimisticState,
  action: FollowOptimisticAction,
): FollowOptimisticState {
  if (state.isFollowing === action.follow) return state;

  return {
    isFollowing: action.follow,
    followersCount: Math.max(
      0,
      state.followersCount + (action.follow ? 1 : -1),
    ),
  };
}

export function useOptimisticBusinessFollow({
  businessId,
  slug,
  canFollow,
  enabled,
}: {
  businessId: number | undefined;
  slug: string | undefined;
  canFollow: boolean;
  enabled: boolean;
}) {
  const t = useTranslations("business");
  const { isFollowing: isFollowingSlug, toggleFollow } = useBusinessFollows();
  const { data, isPending: isFollowersCountPending } =
    useBusinessFollowersCount(businessId);
  const syncBusinessFollow = useSyncBusinessFollow(businessId);
  const [isTogglePending, startTransition] = useTransition();
  const reconciledSlugRef = useRef<string | null>(null);

  const storedFollowing =
    slug && canFollow ? isFollowingSlug(slug) : false;
  const serverCount = data?.count ?? 0;

  const [optimistic, addOptimistic] = useOptimistic(
    { isFollowing: storedFollowing, followersCount: serverCount },
    applyFollowOptimistic,
  );

  useEffect(() => {
    if (!enabled || !businessId || !slug || !storedFollowing) return;
    if (reconciledSlugRef.current === slug) return;
    reconciledSlugRef.current = slug;

    void syncBusinessFollow.mutateAsync({ follow: true }).catch(() => {
      reconciledSlugRef.current = null;
    });
  }, [businessId, enabled, slug, storedFollowing, syncBusinessFollow]);

  const toggle = useCallback(() => {
    if (!slug || !canFollow) return;

    const nextFollow = !optimistic.isFollowing;

    startTransition(async () => {
      addOptimistic({ follow: nextFollow });
      const added = toggleFollow(slug);

      try {
        await syncBusinessFollow.mutateAsync({ follow: added });
        toast.success(
          added ? t("toast.followAdded") : t("toast.followRemoved"),
        );
      } catch (error: unknown) {
        toggleFollow(slug);
        addOptimistic({ follow: !nextFollow });
        if (
          error instanceof ApiError &&
          error.code === "BUSINESS_FOLLOWS_UNAVAILABLE"
        ) {
          toast.error(t("toast.followCountsUnavailable"));
          return;
        }
        toast.error(t("toast.followSyncFailed"));
      }
    });
  }, [
    addOptimistic,
    canFollow,
    optimistic.isFollowing,
    slug,
    syncBusinessFollow,
    t,
    toggleFollow,
  ]);

  return {
    isFollowing: optimistic.isFollowing,
    followersCount: optimistic.followersCount,
    isFollowersCountPending,
    toggleFollow: toggle,
    isTogglePending,
  };
}
