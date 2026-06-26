"use client";

import { Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useBusinessFollowersCount } from "@/domains/business/queries";

export function BusinessProfileFollowersStat({
  businessId,
  count,
  isPending = false,
}: {
  businessId: number;
  /** When set (e.g. from `useOptimistic`), skips the query and uses this count. */
  count?: number;
  isPending?: boolean;
}) {
  const t = useTranslations("business.profile");
  const query = useBusinessFollowersCount(businessId, {
    enabled: count === undefined,
  });

  const resolvedPending = count === undefined ? query.isPending : isPending;
  const resolvedCount =
    count ??
    (query.isError ? null : (query.data?.count ?? 0));

  if (resolvedPending) {
    return null;
  }

  if (resolvedCount == null) {
    return (
      <>
        <span aria-hidden>&bull;</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
          <Users className="h-4 w-4 shrink-0" aria-hidden />
          <span>—</span>
        </span>
      </>
    );
  }

  return (
    <>
      <span aria-hidden>&bull;</span>
      <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
        <Users className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t("followers", { count: resolvedCount })}</span>
      </span>
    </>
  );
}
