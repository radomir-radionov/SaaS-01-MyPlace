"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import {
  AccountKindPicker,
  type AccountKind,
} from "@/domains/auth/components/account-kind-picker";
import {
  AuthFormDivider,
  AuthFormShell,
} from "@/domains/auth/components/auth-form-shell";
import { PasswordInput } from "@/domains/auth/components/password-input";
import { PasswordSuggestButton } from "@/domains/auth/components/password-suggestions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignUp } from "@/domains/auth/mutations/use-sign-up";
import type { SignUpRequestBody } from "@/domains/auth/schemas";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

export default function SignUpPage() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [accountKind, setAccountKind] = React.useState<AccountKind>("client");
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const signUpMutation = useSignUp();
  const googleMutation = useSignInWithGoogle();

  function handleEmailSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    const payload: SignUpRequestBody = {
      name: name.trim(),
      email: email.trim(),
      password,
      locale,
      accountKind,
    };

    signUpMutation.mutate(payload, {
      onSuccess: (hasSession) => {
        if (hasSession) {
          router.replace("/");
          return;
        }
        toast.success(t("checkEmailToConfirm"));
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
      },
    });
  }

  function handleGoogleSignUp() {
    googleMutation.mutate(
      { locale },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = signUpMutation.isPending;
  const isGoogleLoading = googleMutation.isPending;

  return (
    <AuthFormShell
      title={t("signUpTitle")}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("alreadyHaveAccount")}{" "}
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            {t("signIn")}
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleEmailSignUp}>
        <div className="space-y-2">
          <Label htmlFor="name">{t("nameLabel")}</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            placeholder={t("namePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={120}
          />
        </div>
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
            <PasswordSuggestButton
              onPasswordGenerated={(value) => {
                setPassword(value);
                setConfirmPassword(value);
              }}
            />
          </div>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder={t("confirmPasswordPlaceholder")}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <AccountKindPicker
          value={accountKind}
          onChange={setAccountKind}
          disabled={isSubmitting || isGoogleLoading}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting || isGoogleLoading}>
          {isSubmitting ? t("signingUp") : t("signUpSubmit")}
        </Button>
      </form>

      <AuthFormDivider label={t("orContinueWith")} />

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleSignUp}
        disabled={isGoogleLoading || isSubmitting}
      >
        <span className="mr-2 text-base font-semibold text-[#4285F4]">G</span>
        <span>{isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}</span>
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {t("googleSignUpAccountKindNote")}
      </p>
    </AuthFormShell>
  );
}
