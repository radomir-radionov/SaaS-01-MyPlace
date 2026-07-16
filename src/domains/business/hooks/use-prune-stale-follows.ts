"use client";

import { useEffect, useRef } from "react";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import {
  useResolvedFollowedBusinesses,
  type ResolvedFollowedBusiness,
} from "@/domains/business/hooks/use-resolved-followed-businesses";

/** Drops followed slugs that no longer exist so sidebar counts match the list. */
export function usePruneStaleFollows(
  slugs: readonly string[],
  enabled: boolean,
  resolvedItems?: readonly ResolvedFollowedBusiness[],
): void {
  const { removeFollows } = useBusinessFollows();
  const resolved = useResolvedFollowedBusinesses(
    enabled && resolvedItems == null ? slugs : [],
  );
  const items = resolvedItems ?? resolved.items;
  const isLoading =
    resolvedItems != null
      ? resolvedItems.some((item) => item.isLoading)
      : resolved.isLoading;
  const prunedKeyRef = useRef("");

  useEffect(() => {
    if (!enabled || isLoading || slugs.length === 0) return;

    const stale = items.filter((item) => item.isNotFound).map((item) => item.slug);
    if (stale.length === 0) return;

    const key = stale.slice().sort().join("\0");
    if (prunedKeyRef.current === key) return;
    prunedKeyRef.current = key;
    removeFollows(stale);
  }, [enabled, isLoading, items, removeFollows, slugs.length]);
}
