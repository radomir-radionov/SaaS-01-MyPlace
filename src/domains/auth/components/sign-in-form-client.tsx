"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  AuthFormDivider,
  AuthFormShell,
} from "@/domains/auth/components/auth-form-shell";
import { authLinkClassName } from "@/domains/auth/components/auth-control-styles";
import { AuthLegalFooter } from "@/domains/auth/components/auth-legal";
import { GoogleSignInButton } from "@/domains/auth/components/google-sign-in-button";
import { PasswordInput } from "@/domains/auth/components/password-input";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignInWithPassword } from "@/domains/auth/mutations/use-sign-in-with-password";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";

type SignInFormClientProps = Readonly<{
  authError: boolean;
  nextHref: string;
}>;

export function SignInFormClient({
  authError,
  nextHref,
}: SignInFormClientProps) {
  const [credentials, setCredentials] = React.useState({
    email: "",
    password: "",
  });
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(
    null,
  );
  const turnstileRef = React.useRef<TurnstileWidgetHandle>(null);
  const turnstileRequired = isTurnstileClientEnabled();
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const authErrorToastShown = React.useRef(false);
  const signInMutation = useSignInWithPassword();
  const googleMutation = useSignInWithGoogle();

  React.useEffect(() => {
    if (!authError) return;
    if (authErrorToastShown.current) return;
    authErrorToastShown.current = true;
    toast.error(t("authErrorGeneric"));
    router.replace("/sign-in");
  }, [authError, router, t]);

  function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (turnstileRequired && !turnstileToken) {
      toast.error(t("turnstileRequired"));
      return;
    }
    signInMutation.mutate(
      {
        email: credentials.email.trim(),
        password: credentials.password,
        ...(turnstileToken ? { turnstileToken } : {}),
      },
      {
        onSuccess: () => {
          router.replace(nextHref);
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

  function handleGoogleSignIn() {
    googleMutation.mutate(
      { locale, next: nextHref === "/" ? undefined : nextHref },
      {
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : t("authErrorGeneric"),
          );
        },
      },
    );
  }

  const isSubmitting = signInMutation.isPending;
  const isGoogleLoading = googleMutation.isPending;
  const turnstileBlocked = turnstileRequired && !turnstileToken;

  return (
    <AuthFormShell
      title={t("signIn")}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href="/sign-up" className={authLinkClassName}>
            {t("signUp")}
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleEmailSignIn}>
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            value={credentials.email}
            onChange={(e) =>
              setCredentials((current) => ({
                ...current,
                email: e.target.value,
              }))
            }
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Link
              href="/forgot-password"
              className={`text-xs ${authLinkClassName}`}
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder={t("passwordPlaceholder")}
            value={credentials.password}
            onChange={(e) =>
              setCredentials((current) => ({
                ...current,
                password: e.target.value,
              }))
            }
            required
          />
        </div>
        <TurnstileWidget
          ref={turnstileRef}
          action="sign-in"
          onTokenChange={setTurnstileToken}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting || isGoogleLoading || turnstileBlocked}
        >
          {isSubmitting ? t("signingIn") : t("signIn")}
        </Button>
      </form>

      <AuthFormDivider label={t("orContinueWith")} />

      <GoogleSignInButton
        onClick={handleGoogleSignIn}
        disabled={isGoogleLoading || isSubmitting}
      >
        {isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}
      </GoogleSignInButton>
      <AuthLegalFooter />
    </AuthFormShell>
  );
}
