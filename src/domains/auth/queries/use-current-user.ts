"use client";

import { useQuery } from "@tanstack/react-query";

import { meQueryOptions } from "@/domains/auth/queries/me-query-options";
import type { ServerAuthSnapshot } from "@/domains/auth/types/server-auth-snapshot";

export function useCurrentUser(snapshot?: ServerAuthSnapshot) {
  return useQuery(meQueryOptions(snapshot));
}
