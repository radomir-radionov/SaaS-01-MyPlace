"use client";

import { useAuthSessionSync } from "@/domains/auth/hooks/use-auth-session-sync";

/** Mounted once under QueryProvider — no UI. */
export function AuthSessionSync() {
  useAuthSessionSync();
  return null;
}
