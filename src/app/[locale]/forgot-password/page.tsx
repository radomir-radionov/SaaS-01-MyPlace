"use client";

import * as React from "react";
import { Link } from "@/shared/i18n/navigation";
import { AuthFormShell } from "@/domains/auth/components/auth-form-shell";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useForgotPassword } from "@/domains/auth/mutations/use-forgot-password";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const t = useTranslations("Auth");
  const locale = useLocale();
  const forgotMutation = useForgotPassword();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    forgotMutation.mutate(
      { email: email.trim(), locale },
      {
        onSuccess: () => {
          setSent(true);
          toast.success(t("resetSent"));
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = forgotMutation.isPending;

  return (
    <AuthFormShell
      title={t("forgotTitle")}
      subtitle={t("forgotSubtitle")}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("rememberPassword")}{" "}
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            {t("backToSignIn")}
          </Link>
        </p>
      }
    >
      {sent ? (
        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          {t("resetSentDetail")}
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("sendingReset") : t("sendReset")}
          </Button>
        </form>
      )}
    </AuthFormShell>
  );
}
