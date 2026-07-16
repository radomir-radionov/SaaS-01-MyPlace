"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { AuthFormShell } from "@/domains/auth/components/auth-form-shell";
import { authLinkClassName } from "@/domains/auth/components/auth-control-styles";
import { AuthLegalFooter } from "@/domains/auth/components/auth-legal";
import { useForgotPassword } from "@/domains/auth/mutations/use-forgot-password";
import { TurnstileWidget } from "@/shared/components/turnstile-widget";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useTurnstileField } from "@/shared/hooks/use-turnstile-field";
import { Link } from "@/shared/i18n/navigation";

export function ForgotPasswordFormClient() {
  const [form, setForm] = React.useState({ email: "", sent: false });
  const turnstile = useTurnstileField("forgot-password");
  const t = useTranslations("Auth");
  const locale = useLocale();
  const forgotMutation = useForgotPassword();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!turnstile.ensureReady(() => toast.error(t("turnstileRequired")))) {
      return;
    }
    forgotMutation.mutate(
      {
        email: form.email.trim(),
        locale,
        ...turnstile.tokenFields(),
      },
      {
        onSuccess: () => {
          setForm((prev) => ({ ...prev, sent: true }));
          toast.success(t("resetSent"));
        },
        onError: (err) => {
          turnstile.handleSubmitError(err);
          toast.error(
            err instanceof Error ? err.message : t("authErrorGeneric"),
          );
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
          <Link href="/sign-in" className={authLinkClassName}>
            {t("backToSignIn")}
          </Link>
        </p>
      }
    >
      {form.sent ? (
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
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              required
            />
          </div>
          {turnstile.showWidget ? (
            <TurnstileWidget {...turnstile.widgetProps} />
          ) : null}
          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || turnstile.blocked}
          >
            {isSubmitting ? t("sendingReset") : t("sendReset")}
          </Button>
        </form>
      )}
      <AuthLegalFooter />
    </AuthFormShell>
  );
}
