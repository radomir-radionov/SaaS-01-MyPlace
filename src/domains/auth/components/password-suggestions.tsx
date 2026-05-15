"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import { generateSecurePassword } from "@/domains/auth/password-requirements";
import { cn } from "@/shared/lib/utils";

type PasswordSuggestProps = {
  onPasswordGenerated: (password: string) => void;
  className?: string;
};

export function PasswordSuggestButton({
  onPasswordGenerated,
  className,
}: PasswordSuggestProps) {
  const t = useTranslations("Auth");

  function handleSuggestPassword() {
    onPasswordGenerated(generateSecurePassword());
    toast.success(t("passwordGenerated"));
  }

  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className={cn(
        "h-auto shrink-0 gap-1.5 px-0 py-0 text-xs font-medium",
        className,
      )}
      onClick={handleSuggestPassword}
    >
      <Sparkles className="size-3.5" aria-hidden />
      {t("passwordSuggestAction")}
    </Button>
  );
}

/** @deprecated Prefer `PasswordSuggestButton` in a label row. */
export function PasswordSuggestions({
  onPasswordGenerated,
  className,
}: PasswordSuggestProps) {
  return (
    <div className={cn("mt-2 flex justify-end", className)}>
      <PasswordSuggestButton onPasswordGenerated={onPasswordGenerated} />
    </div>
  );
}
