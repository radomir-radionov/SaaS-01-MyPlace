"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

import { authGhostButtonClassName } from "@/domains/auth/components/auth-control-styles";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type AuthFormBackButtonProps = Readonly<{
  className?: string;
}>;

export function AuthFormBackButton({ className }: AuthFormBackButtonProps) {
  const t = useTranslations("Auth");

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
      asChild
    >
      <Link href="/">
        <ArrowLeft className="size-4" />
        {t("back")}
      </Link>
    </Button>
  );
}
