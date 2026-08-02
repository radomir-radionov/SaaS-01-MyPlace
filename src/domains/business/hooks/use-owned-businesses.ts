"use client";

import { useMemo } from "react";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useMyBusinesses } from "@/domains/business/queries";

export type OwnedBusinessSets = Readonly<{
  businessIds: ReadonlySet<number>;
  slugs: ReadonlySet<string>;
}>;

const EMPTY_OWNED: OwnedBusinessSets = {
  businessIds: new Set<number>(),
  slugs: new Set<string>(),
};

/** Slugs and ids for businesses the signed-in owner account manages. */
export function useOwnedBusinesses(): OwnedBusinessSets {
  const { data: user } = useCurrentUser();
  const { data } = useMyBusinesses(hasOwnerNavAccess(user));

  return useMemo(() => {
    const businesses = data?.businesses;
    if (!businesses?.length) return EMPTY_OWNED;

    return {
      businessIds: new Set(businesses.map((row) => row.businessId)),
      slugs: new Set(businesses.map((row) => row.slug)),
    };
  }, [data?.businesses]);
}
