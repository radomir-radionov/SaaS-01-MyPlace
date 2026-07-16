"use client";

import { useEffect } from "react";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { clearBrowserConsumerSavedStateOnSignOut } from "@/shared/lib/user-scoped-consumer-storage";

/** Drops stale cart/follow/request local state once the session is confirmed guest. */
export function useGuestConsumerSavedStateCleanup(): void {
  const { data: user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (isLoading) return;
    if (user != null) return;
    clearBrowserConsumerSavedStateOnSignOut();
  }, [isLoading, user]);
}
