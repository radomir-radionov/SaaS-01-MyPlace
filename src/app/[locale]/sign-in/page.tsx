"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import {
  AuthFormDivider,
  AuthFormShell,
} from "@/domains/auth/components/auth-form-shell";
import { PasswordInput } from "@/domains/auth/components/password-input";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  nextParamToAppHref,
  sanitizeNextPath,
} from "@/shared/i18n/auth-paths";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignInWithPassword } from "@/domains/auth/mutations/use-sign-in-with-password";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

export default function SignInPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const authErrorToastShown = React.useRef(false);
  const signInMutation = useSignInWithPassword();
  const googleMutation = useSignInWithGoogle();

  React.useEffect(() => {
    if (searchParams.get("error") !== "auth") return;
    if (authErrorToastShown.current) return;
    authErrorToastShown.current = true;
    toast.error(t("authErrorGeneric"));
    router.replace("/sign-in");
  }, [searchParams, router, t]);

  function postSignInHref(): string {
    const raw = searchParams.get("next");
    const safe = raw ? sanitizeNextPath(raw, locale) : null;
    if (safe) return nextParamToAppHref(safe);
    return "/";
  }

  function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    signInMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => {
          router.replace(postSignInHref());
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  function handleGoogleSignIn() {
    googleMutation.mutate(
      { locale },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = signInMutation.isPending;
  const isGoogleLoading = googleMutation.isPending;

  return (
    <AuthFormShell
      title={t("signIn")}
      subtitle={t("signInSubtitle")}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href="/sign-up" className="font-medium text-primary hover:underline">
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting || isGoogleLoading}>
          {isSubmitting ? t("signingIn") : t("signIn")}
        </Button>
      </form>

      <AuthFormDivider label={t("orContinueWith")} />

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleSignIn}
        disabled={isGoogleLoading || isSubmitting}
      >
        <span className="mr-2 text-base font-semibold text-[#4285F4]">G</span>
        <span>{isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}</span>
      </Button>
    </AuthFormShell>
  );
}
