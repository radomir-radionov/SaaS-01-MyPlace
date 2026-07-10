"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { AuthFormShell } from "@/domains/auth/components/auth-form-shell";
import { authLinkClassName } from "@/domains/auth/components/auth-control-styles";
import { AuthLegalFooter } from "@/domains/auth/components/auth-legal";
import { useForgotPassword } from "@/domains/auth/mutations/use-forgot-password";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Link } from "@/shared/i18n/navigation";
import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";

export function ForgotPasswordFormClient() {
  const [form, setForm] = React.useState({ email: "", sent: false });
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(
    null,
  );
  const turnstileRef = React.useRef<TurnstileWidgetHandle>(null);
  const turnstileRequired = isTurnstileClientEnabled();
  const t = useTranslations("Auth");
  const locale = useLocale();
  const forgotMutation = useForgotPassword();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (turnstileRequired && !turnstileToken) {
      toast.error(t("turnstileRequired"));
      return;
    }
    forgotMutation.mutate(
      {
        email: form.email.trim(),
        locale,
        ...(turnstileToken ? { turnstileToken } : {}),
      },
      {
        onSuccess: () => {
          setForm((prev) => ({ ...prev, sent: true }));
          toast.success(t("resetSent"));
        },
        onError: (err) => {
          turnstileRef.current?.reset();
          toast.error(
            err instanceof Error ? err.message : t("authErrorGeneric"),
          );
        },
      },
    );
  }

  const isSubmitting = forgotMutation.isPending;
  const turnstileBlocked = turnstileRequired && !turnstileToken;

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
          <TurnstileWidget
            ref={turnstileRef}
            action="forgot-password"
            onTokenChange={setTurnstileToken}
          />
          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || turnstileBlocked}
          >
            {isSubmitting ? t("sendingReset") : t("sendReset")}
          </Button>
        </form>
      )}
      <AuthLegalFooter />
    </AuthFormShell>
  );
}
