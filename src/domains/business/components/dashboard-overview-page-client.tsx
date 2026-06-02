"use client";

import { useEffect } from "react";

import { canAccessOwnerOverview } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardOverviewContent } from "@/domains/business/components/dashboard-overview-content";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useRouter } from "@/shared/i18n/navigation";

export function DashboardOverviewPageClient() {
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const canAccess = canAccessOwnerOverview(user);

  useEffect(() => {
    if (sessionLoading) return;
    if (!canAccess) {
      router.replace("/pricing");
    }
  }, [sessionLoading, canAccess, router]);

  if (sessionLoading || !canAccess) {
    return (
      <section aria-busy="true" className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="rounded-xl border p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-4 h-9 w-20" />
              <Skeleton className="mt-3 h-4 w-40" />
            </div>
          ))}
        </div>
        <div className="rounded-xl border p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-52 w-full" />
        </div>
      </section>
    );
  }

  return <DashboardOverviewContent />;
}
