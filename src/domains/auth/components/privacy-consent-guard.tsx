"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "@/shared/i18n/navigation";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";

export function PrivacyConsentGuard({ children }: { children: React.ReactNode }) {
  const { data: user, needsPrivacyConsent, isSessionLoading } = useCurrentUser();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isSessionLoading) return;
    if (!user || !needsPrivacyConsent) return;
    if (pathname === "/privacy") return;
    router.replace("/privacy?consent=required");
  }, [isSessionLoading, needsPrivacyConsent, pathname, router, user]);

  if (!isSessionLoading && user && needsPrivacyConsent && pathname !== "/privacy") {
    return null;
  }

  return children;
}
