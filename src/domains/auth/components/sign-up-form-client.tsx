"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  AccountKindPicker,
  type AccountKind,
} from "@/domains/auth/components/account-kind-picker";
import {
  AuthFormDivider,
  AuthFormShell,
} from "@/domains/auth/components/auth-form-shell";
import { authLinkClassName } from "@/domains/auth/components/auth-control-styles";
import {
  AuthLegalFooter,
  PrivacyConsentField,
  TermsConsentField,
} from "@/domains/auth/components/auth-legal";
import { GoogleSignInButton } from "@/domains/auth/components/google-sign-in-button";
import { PasswordInput } from "@/domains/auth/components/password-input";
import { PasswordSuggestButton } from "@/domains/auth/components/password-suggestions";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignUp } from "@/domains/auth/mutations/use-sign-up";
import type { SignUpRequestBody } from "@/domains/auth/schemas";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";

type SignUpFormClientProps = Readonly<{
  nextHref: string;
  formToken: string;
}>;

export function SignUpFormClient({ nextHref, formToken }: SignUpFormClientProps) {
  const [acceptedPrivacyPolicy, setAcceptedPrivacyPolicy] = React.useState(false);
  const [acceptedTermsOfService, setAcceptedTermsOfService] = React.useState(false);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(
    null,
  );
  const turnstileRef = React.useRef<TurnstileWidgetHandle>(null);
  const turnstileRequired = isTurnstileClientEnabled();
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    accountKind: "client" as AccountKind,
    companyWebsite: "",
  });
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const signUpMutation = useSignUp();
  const googleMutation = useSignInWithGoogle();

  function handleEmailSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    if (!acceptedPrivacyPolicy || !acceptedTermsOfService) {
      toast.error(t("privacyConsentRequired"));
      return;
    }
    if (turnstileRequired && !turnstileToken) {
      toast.error(t("turnstileRequired"));
      return;
    }
    const payload: SignUpRequestBody = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      locale,
      accountKind: form.accountKind,
      acceptedPrivacyPolicy: true,
      acceptedTermsOfService: true,
      companyWebsite: form.companyWebsite,
      formToken,
      ...(turnstileToken ? { turnstileToken } : {}),
    };

    signUpMutation.mutate(payload, {
      onSuccess: ({ hasSession }) => {
        if (hasSession) {
          router.replace(nextHref);
          return;
        }
        toast.success(t("checkEmailToConfirm"));
      },
      onError: (err) => {
        turnstileRef.current?.reset();
        toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
      },
    });
  }

  function handleGoogleSignUp() {
    if (!acceptedPrivacyPolicy || !acceptedTermsOfService) {
      toast.error(t("privacyConsentRequired"));
      return;
    }

    googleMutation.mutate(
      {
        locale,
        next: nextHref === "/" ? undefined : nextHref,
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = signUpMutation.isPending;
  const isGoogleLoading = googleMutation.isPending;
  const consentBlocked = !acceptedPrivacyPolicy || !acceptedTermsOfService;
  const turnstileBlocked = turnstileRequired && !turnstileToken;

  return (
    <AuthFormShell
      title={t("signUpTitle")}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("alreadyHaveAccount")}{" "}
          <Link href="/sign-in" className={authLinkClassName}>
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
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, name: e.target.value }))
            }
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
            value={form.email}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, email: e.target.value }))
            }
            required
          />
        </div>

        <div
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
          aria-hidden
        >
          <Label htmlFor="companyWebsite">Company website</Label>
          <Input
            id="companyWebsite"
            name="companyWebsite"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.companyWebsite}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, companyWebsite: e.target.value }))
            }
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <PasswordSuggestButton
              onPasswordGenerated={(value) => {
                setForm((prev) => ({
                  ...prev,
                  password: value,
                  confirmPassword: value,
                }));
              }}
            />
          </div>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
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
            value={form.confirmPassword}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
            }
            required
            minLength={8}
          />
        </div>

        <AccountKindPicker
          value={form.accountKind}
          onChange={(accountKind) =>
            setForm((prev) => ({ ...prev, accountKind }))
          }
          disabled={isSubmitting || isGoogleLoading}
        />

        <PrivacyConsentField
          checked={acceptedPrivacyPolicy}
          onCheckedChange={setAcceptedPrivacyPolicy}
          disabled={isSubmitting || isGoogleLoading}
        />

        <TermsConsentField
          checked={acceptedTermsOfService}
          onCheckedChange={setAcceptedTermsOfService}
          disabled={isSubmitting || isGoogleLoading}
        />

        <TurnstileWidget
          ref={turnstileRef}
          action="sign-up"
          onTokenChange={setTurnstileToken}
        />

        <Button
          type="submit"
          className="w-full"
          disabled={
            isSubmitting || isGoogleLoading || consentBlocked || turnstileBlocked
          }
        >
          {isSubmitting ? t("signingUp") : t("signUpSubmit")}
        </Button>
      </form>

      <AuthFormDivider label={t("orContinueWith")} />

      <GoogleSignInButton
        onClick={handleGoogleSignUp}
        disabled={isGoogleLoading || isSubmitting || consentBlocked}
      >
        {isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}
      </GoogleSignInButton>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {t("googleSignUpAccountKindNote")}
      </p>
      <AuthLegalFooter />
    </AuthFormShell>
  );
}
