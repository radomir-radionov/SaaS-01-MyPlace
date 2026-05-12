"use client";

import { useQuery } from "@tanstack/react-query";

import { meQueryOptions } from "@/domains/auth/queries/me-query-options";

export function useCurrentUser() {
  return useQuery(meQueryOptions());
}
