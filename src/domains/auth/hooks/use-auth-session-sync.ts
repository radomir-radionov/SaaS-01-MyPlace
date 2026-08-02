"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import {
  subscribeAuthSessionBroadcast,
  type AuthSessionBroadcastMessage,
} from "@/domains/auth/lib/auth-session-broadcast";
import {
  applyRemoteSignedOut,
  scheduleAuthSessionCacheRefresh,
  scheduleAuthSessionVisibilityRefresh,
} from "@/domains/auth/lib/refresh-auth-session-cache";

function isVisitDialogOpenInSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Object.keys(sessionStorage).some((key) =>
      key.startsWith("myplace-visit-dialog-open:"),
    );
  } catch {
    return false;
  }
}

function handleBroadcastMessage(
  queryClient: ReturnType<typeof useQueryClient>,
  message: AuthSessionBroadcastMessage,
): void {
  if (message.type === "signed-out") {
    applyRemoteSignedOut(queryClient);
    return;
  }
  scheduleAuthSessionCacheRefresh(queryClient);
}

/**
 * Keeps TanStack auth cache aligned when another tab signs in/out or Supabase
 * cookies rotate (multi-tab refresh races).
 */
export function useAuthSessionSync(): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribeBroadcast = subscribeAuthSessionBroadcast((message) => {
      handleBroadcastMessage(queryClient, message);
    });

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (isVisitDialogOpenInSession()) return;
      scheduleAuthSessionVisibilityRefresh(queryClient);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      unsubscribeBroadcast();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [queryClient]);
}
