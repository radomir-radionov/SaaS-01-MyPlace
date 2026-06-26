"use client";

import { ArrowLeft } from "lucide-react";
import { useCallback } from "react";
import { useTranslations } from "next-intl";

import { authGhostButtonClassName } from "@/domains/auth/components/auth-control-styles";
import { Button } from "@/shared/components/ui/button";
import { useRouter } from "@/shared/i18n/navigation";
import { navigateBack } from "@/shared/lib/history-back";
import { cn } from "@/shared/lib/utils";

type AuthFormBackButtonProps = Readonly<{
  className?: string;
  fallbackHref?: string;
}>;

export function AuthFormBackButton({
  className,
  fallbackHref = "/",
}: AuthFormBackButtonProps) {
  const t = useTranslations("Auth");
  const router = useRouter();

  const handleBack = useCallback(() => {
    navigateBack(router, fallbackHref);
  }, [router, fallbackHref]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn(
        "shrink-0 gap-1.5 rounded-full",
        authGhostButtonClassName,
        className,
      )}
      onClick={handleBack}
    >
      <ArrowLeft className="size-4" />
      {t("back")}
    </Button>
  );
}
